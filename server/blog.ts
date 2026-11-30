import { z } from 'zod';
import {
  type AdminPost,
  CONTENT_MAX,
  IMAGE_FORMATS,
  type ImageContentType,
  type Post,
  type PostImage,
  type PostSummary,
  TITLE_MAX,
  toExcerpt,
} from '../shared/blog.js';
import { apiError, json, methodNotAllowed } from './http.js';
import { createStorage, readStorageConfig, StorageConfigError, type Storage } from './storage.js';

/**
 * Blog yazıları R2'de durur, ayrı veritabanı yoktur:
 *
 * - `blog/index.json`: yazılar (başlık, içerik, görsel bilgisi), yeniden eskiye.
 * - `blog/images/<görsel kimliği>/full.<uzantı>` ve `thumb.<uzantı>`: kapak görseli.
 *
 * Görseller r2.dev'den değil sitenin kendi adresinden aktarılır: görsel adresi R2 anahtarının `/api/` altına
 * konmuş hâlidir (`blog/images/…` → `/api/blog/images/…`).
 */
/** Yüklenebilecek görselin en uzun kenarı (px). */
export const MAX_DIMENSION = 4096;

const MANIFEST_KEY = 'blog/index.json';
const IMAGE_FOLDER = 'blog/images';

const contentTypeSchema = z.enum(Object.keys(IMAGE_FORMATS) as [ImageContentType]);

// Türkçe zorunlu, İngilizce isteğe bağlıdır.
const localizedText = (max: number) =>
  z.object({ tr: z.string().trim().min(1).max(max), en: z.string().trim().max(max).default('') });

export const postTextSchema = z.object({ title: localizedText(TITLE_MAX), content: localizedText(CONTENT_MAX) });

const storedImageSchema = z.object({
  id: z.uuid(),
  contentType: contentTypeSchema,
  width: z.number().int().positive(),
  height: z.number().int().positive(),
});

const postSchema = postTextSchema.extend({
  id: z.uuid(),
  slug: z.string(),
  image: storedImageSchema,
  createdAt: z.string(),
  updatedAt: z.string(),
});

const manifestSchema = z.object({ version: z.literal(1), posts: z.array(postSchema) });

export type StoredImage = z.infer<typeof storedImageSchema>;
export type StoredPost = z.infer<typeof postSchema>;

export function imageKeys({ id, contentType }: Pick<StoredImage, 'id' | 'contentType'>) {
  const extension = IMAGE_FORMATS[contentType];
  return { full: `${IMAGE_FOLDER}/${id}/full.${extension}`, thumb: `${IMAGE_FOLDER}/${id}/thumb.${extension}` };
}

export async function readPosts(storage: Storage): Promise<{ posts: StoredPost[]; etag: string | null }> {
  const stored = await storage.getJson(MANIFEST_KEY);
  if (!stored) return { posts: [], etag: null };
  return { posts: manifestSchema.parse(stored.data).posts, etag: stored.etag };
}

const MAX_WRITE_ATTEMPTS = 4;

/**
 * Listeyi okur, `change` ile değiştirir ve koşullu yazar. Arada başka bir istek listeyi değiştirdiyse baştan okur.
 * `change` `null` dönerse yazmadan çıkar (ör. kayıt bulunamadı).
 */
export async function updatePosts<T>(
  storage: Storage,
  change: (posts: StoredPost[]) => { posts: StoredPost[]; result: T } | null,
): Promise<T | null> {
  for (let attempt = 0; attempt < MAX_WRITE_ATTEMPTS; attempt += 1) {
    const { posts, etag } = await readPosts(storage);
    const changed = change(posts);
    if (!changed) return null;
    const manifest = { version: 1, posts: changed.posts };
    if ((await storage.putJson(MANIFEST_KEY, manifest, etag)) === 'ok') return changed.result;
  }
  throw new Error('Blog listesi art arda çakışma nedeniyle yazılamadı.');
}

/** Ayarlar eksikse `null`: çağıran `storage_not_configured` döner. */
export function getStorage(): Storage | null {
  try {
    return createStorage(readStorageConfig());
  } catch (cause) {
    if (cause instanceof StorageConfigError) return null;
    throw cause;
  }
}

function toImage(image: StoredImage): PostImage {
  const keys = imageKeys(image);
  return { url: `/api/${keys.full}`, thumbUrl: `/api/${keys.thumb}`, width: image.width, height: image.height };
}

export function toAdminPost(post: StoredPost): AdminPost {
  return { ...post, image: toImage(post.image) };
}

function toSummary(post: StoredPost): PostSummary {
  return {
    id: post.id,
    slug: post.slug,
    title: post.title,
    excerpt: { tr: toExcerpt(post.content.tr), en: toExcerpt(post.content.en) },
    image: toImage(post.image),
    createdAt: post.createdAt,
  };
}

const IMAGE_PATTERN = /^\/api\/(blog\/images\/[0-9a-f-]{36}\/(?:full|thumb)\.(?:webp|jpg))$/;
const POST_PATTERN = /^\/api\/blog\/([a-z0-9-]+)$/;
// Görsel kimliği her yüklemede yenidir, dosyalar değişmez. `s-maxage` Vercel CDN'inin yanıtı saklaması içindir.
const IMAGE_CACHE_CONTROL = 'public, max-age=31536000, s-maxage=31536000, immutable';
// Yazılar kısa süre CDN önbelleğinde tutulur: panelde yapılan değişiklik en geç yaklaşık bir dakikada görünür.
const LIST_CACHE_CONTROL = 'public, max-age=0, s-maxage=60, stale-while-revalidate=600';
const FORWARDED_FILE_HEADERS = ['content-type', 'content-length', 'etag', 'last-modified'];

/** Görseli R2'den okuyup aktarır. Yalnızca blog görsel kalıbına uyan anahtarlar okunabilir. */
async function handleImage(request: Request, storage: Storage, method: 'GET' | 'HEAD', key: string): Promise<Response> {
  const stored = await storage.getObject(key, method, request.headers.get('if-none-match'));
  if (!stored) return apiError('not_found', 404);

  const headers = new Headers({ 'Cache-Control': IMAGE_CACHE_CONTROL, 'X-Content-Type-Options': 'nosniff' });
  for (const name of FORWARDED_FILE_HEADERS) {
    const value = stored.headers.get(name);
    if (value) headers.set(name, value);
  }
  return new Response(stored.status === 304 || method === 'HEAD' ? null : stored.body, {
    status: stored.status,
    headers,
  });
}

/**
 * Herkese açık uçlar:
 *
 * - `GET /api/blog` → `{ posts }` (içeriksiz, özetli)
 * - `GET /api/blog/<slug>` → `{ post }`
 * - `GET /api/blog/images/<id>/<full|thumb>.<uzantı>` → görsel
 */
export async function handlePublicBlog(request: Request, pathname: string): Promise<Response> {
  const method = request.method.toUpperCase();
  if (method !== 'GET' && method !== 'HEAD') return methodNotAllowed(['GET', 'HEAD']);
  const storage = getStorage();
  if (!storage) return apiError('storage_not_configured', 500);

  const imageKey = IMAGE_PATTERN.exec(pathname)?.[1];
  if (imageKey) return handleImage(request, storage, method, imageKey);

  const slug = POST_PATTERN.exec(pathname)?.[1];
  if (pathname !== '/api/blog' && !slug) return apiError('not_found', 404);

  const { posts } = await readPosts(storage);
  const headers = { 'Cache-Control': LIST_CACHE_CONTROL };
  if (!slug) return json({ posts: posts.map(toSummary) }, 200, headers);

  const found = posts.find((post) => post.slug === slug);
  if (!found) return apiError('not_found', 404);
  const post: Post = { ...toSummary(found), content: found.content };
  return json({ post }, 200, headers);
}

