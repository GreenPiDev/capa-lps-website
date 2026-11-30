import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { IMAGE_FORMATS, type ImageContentType } from '../../shared/blog.js';
import {
  getStorage,
  imageKeys,
  MAX_DIMENSION,
  postTextSchema,
  readPosts,
  type StoredImage,
  type StoredPost,
  toAdminPost,
  updatePosts,
} from '../blog.js';
import { apiError, json, methodNotAllowed, readJsonBody } from '../http.js';
import { toSlug } from '../slug.js';
import type { Storage } from '../storage.js';

/**
 * Panelin blog uçları (oturum `handler.ts` içinde doğrulanır):
 *
 * - `GET    /api/admin/posts`          → yazı listesi
 * - `POST   /api/admin/posts/uploads`  { contentType } → görsel kimliği ve iki imzalı yükleme adresi
 * - `POST   /api/admin/posts`          { title, content, image } → yazı ekler
 * - `PATCH  /api/admin/posts/:id`      { title, content, image? } → günceller, `image` verilirse görsel değişir
 * - `DELETE /api/admin/posts/:id`      → yazıyı ve görselini siler
 *
 * Yükleme iki adımlıdır: tarayıcı dosyaları imzalı adreslere doğrudan R2'ye yükler (Vercel'in istek boyutu sınırına
 * takılmaz), sonra kaydı gönderir. Sunucu kayıttan önce dosyaların R2'de olduğunu doğrular.
 */
const UPLOAD_URL_TTL_SECONDS = 10 * 60;
const MAX_FULL_BYTES = 15 * 1024 * 1024;
const MAX_THUMB_BYTES = 2 * 1024 * 1024;
const IMAGE_CACHE_CONTROL = 'public, max-age=31536000, immutable';

const contentTypeSchema = z.enum(Object.keys(IMAGE_FORMATS) as [ImageContentType]);
const idSchema = z.uuid();
const uploadRequestSchema = z.object({ contentType: contentTypeSchema });
const uploadedImageSchema = z.object({
  id: idSchema,
  contentType: contentTypeSchema,
  width: z.number().int().positive().max(MAX_DIMENSION),
  height: z.number().int().positive().max(MAX_DIMENSION),
});
const createPostSchema = postTextSchema.extend({ image: uploadedImageSchema });
const updatePostSchema = postTextSchema.extend({ image: uploadedImageSchema.optional() });

async function deleteImage(storage: Storage, image: StoredImage): Promise<void> {
  const keys = imageKeys(image);
  await Promise.all([storage.delete(keys.full), storage.delete(keys.thumb)]);
}

/** Yükleme eksiksiz ve kurallara uygun mu? Değilse geride dosya bırakılmaz. */
async function verifyUpload(storage: Storage, image: StoredImage): Promise<boolean> {
  const keys = imageKeys(image);
  const [full, thumb] = await Promise.all([storage.head(keys.full), storage.head(keys.thumb)]);
  const isValid =
    full !== null &&
    thumb !== null &&
    full.contentType === image.contentType &&
    thumb.contentType === image.contentType &&
    full.size <= MAX_FULL_BYTES &&
    thumb.size <= MAX_THUMB_BYTES;
  if (!isValid) await deleteImage(storage, image);
  return isValid;
}

async function createUpload(request: Request, storage: Storage): Promise<Response> {
  const parsed = uploadRequestSchema.safeParse(await readJsonBody(request));
  if (!parsed.success) return apiError('invalid_request', 400);

  const { contentType } = parsed.data;
  const id = randomUUID();
  const keys = imageKeys({ id, contentType });
  const headers = { 'Content-Type': contentType, 'Cache-Control': IMAGE_CACHE_CONTROL };
  const [full, thumb] = await Promise.all([
    storage.presignPut(keys.full, headers, UPLOAD_URL_TTL_SECONDS),
    storage.presignPut(keys.thumb, headers, UPLOAD_URL_TTL_SECONDS),
  ]);
  return json({ id, uploadUrls: { full, thumb }, headers });
}

/** Adres başlıktan üretilir; aynısı varsa sonuna sayı eklenir. `images`, görsel klasörünün adresiyle çakışmasın. */
function uniqueSlug(title: string, posts: StoredPost[]): string {
  const base = toSlug(title);
  const taken = new Set(['images', ...posts.map((post) => post.slug)]);
  let slug = base;
  for (let suffix = 2; taken.has(slug); suffix += 1) slug = `${base}-${suffix}`;
  return slug;
}

async function createPost(request: Request, storage: Storage): Promise<Response> {
  const parsed = createPostSchema.safeParse(await readJsonBody(request));
  if (!parsed.success) return apiError('invalid_request', 400);
  const { title, content, image } = parsed.data;
  if (!(await verifyUpload(storage, image))) return apiError('upload_incomplete', 400);

  const now = new Date().toISOString();
  const saved = await updatePosts(storage, (posts) => {
    if (posts.some((post) => post.image.id === image.id)) return null;
    const post: StoredPost = {
      id: randomUUID(),
      slug: uniqueSlug(title.tr, posts),
      title,
      content,
      image,
      createdAt: now,
      updatedAt: now,
    };
    return { posts: [post, ...posts], result: post };
  });
  if (!saved) return apiError('conflict', 409);
  return json({ post: toAdminPost(saved) }, 201);
}

async function updatePost(request: Request, storage: Storage, id: string): Promise<Response> {
  const parsed = updatePostSchema.safeParse(await readJsonBody(request));
  if (!parsed.success) return apiError('invalid_request', 400);
  const { title, content, image } = parsed.data;
  if (image && !(await verifyUpload(storage, image))) return apiError('upload_incomplete', 400);

  // Adres (slug) başlık değişse de aynı kalır, paylaşılmış bağlantılar kırılmaz.
  const updated = await updatePosts(storage, (posts) => {
    const index = posts.findIndex((post) => post.id === id);
    if (index === -1) return null;
    const previous = posts[index];
    const post: StoredPost = {
      ...previous,
      title,
      content,
      image: image ?? previous.image,
      updatedAt: new Date().toISOString(),
    };
    return { posts: posts.with(index, post), result: { post, previous } };
  });

  if (!updated) {
    if (image) await deleteImage(storage, image);
    return apiError('not_found', 404);
  }
  // Eski görsel, liste yeni görseli gösterdikten sonra silinir.
  if (updated.previous.image.id !== updated.post.image.id) await deleteImage(storage, updated.previous.image);
  return json({ post: toAdminPost(updated.post) });
}

async function deletePost(storage: Storage, id: string): Promise<Response> {
  const removed = await updatePosts(storage, (posts) => {
    const post = posts.find((existing) => existing.id === id);
    if (!post) return null;
    return { posts: posts.filter((existing) => existing.id !== id), result: post };
  });
  if (!removed) return apiError('not_found', 404);

  // Önce listeden çıkarılır, sitede hemen görünmez olur; görsel ardından silinir.
  await deleteImage(storage, removed.image);
  return json({ ok: true });
}

/** `subPath`, `/api/admin/posts` sonrasındaki kısımdır: '', '/uploads' veya '/<id>'. */
export async function handleAdminPosts(request: Request, method: string, subPath: string): Promise<Response> {
  const storage = getStorage();
  if (!storage) return apiError('storage_not_configured', 500);

  if (subPath === '') {
    if (method === 'GET') {
      const { posts } = await readPosts(storage);
      return json({ posts: posts.map(toAdminPost) });
    }
    if (method === 'POST') return createPost(request, storage);
    return methodNotAllowed(['GET', 'POST']);
  }

  if (subPath === '/uploads') {
    return method === 'POST' ? createUpload(request, storage) : methodNotAllowed(['POST']);
  }

  const id = idSchema.safeParse(subPath.slice(1));
  if (!id.success) return apiError('not_found', 404);
  if (method === 'PATCH') return updatePost(request, storage, id.data);
  if (method === 'DELETE') return deletePost(storage, id.data);
  return methodNotAllowed(['PATCH', 'DELETE']);
}
