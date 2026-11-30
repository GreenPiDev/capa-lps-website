import type { AdminPost, LocalizedText, UploadedImage } from '../../../shared/blog';
import type { StatsRange, StatsReport } from '../../../shared/stats';
import type { PreparedImage } from './prepareImage';

/**
 * Yönetim paneli API istemcisi (`server/admin/`). Oturum HttpOnly çerezdedir, istemci onu göremez;
 * oturumun açık olup olmadığı `/api/admin/session` ile öğrenilir.
 */
const API_BASE = '/api/admin';

export type AdminUser = { email: string };

/** Sunucunun döndürdüğü hata kodları (`server/http.ts`). Ağ hatası ve beklenmeyen yanıtlar `unknown` olur. */
const KNOWN_CODES = [
  'invalid_credentials',
  'invalid_request',
  'not_configured',
  'unauthorized',
  'storage_not_configured',
  'stats_not_configured',
  'upload_incomplete',
  'not_found',
  'conflict',
] as const;

export type AdminErrorCode = (typeof KNOWN_CODES)[number] | 'unknown';

export class AdminApiError extends Error {
  readonly code: AdminErrorCode;

  constructor(code: AdminErrorCode) {
    super(`Yönetim paneli isteği başarısız: ${code}`);
    this.code = code;
  }
}

export function errorCode(error: unknown): AdminErrorCode {
  return error instanceof AdminApiError ? error.code : 'unknown';
}

async function request<T>(method: 'GET' | 'POST' | 'PATCH' | 'DELETE', path: string, data?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      credentials: 'same-origin',
      headers: { Accept: 'application/json', ...(method !== 'GET' && { 'Content-Type': 'application/json' }) },
      body: method === 'GET' ? undefined : JSON.stringify(data ?? {}),
    });
  } catch {
    throw new AdminApiError('unknown');
  }

  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const code = (body as { error?: unknown } | null)?.error;
    throw new AdminApiError(KNOWN_CODES.find((known) => known === code) ?? 'unknown');
  }
  return body as T;
}

/** Açık oturumun kullanıcısını döndürür, oturum yoksa `null`. */
export async function fetchSession(): Promise<AdminUser | null> {
  try {
    return (await request<{ user: AdminUser }>('GET', '/session')).user;
  } catch (error) {
    if (errorCode(error) === 'unauthorized') return null;
    throw error;
  }
}

export async function login(email: string, password: string): Promise<AdminUser> {
  return (await request<{ user: AdminUser }>('POST', '/login', { email, password })).user;
}

export async function logout(): Promise<void> {
  await request('POST', '/logout');
}

export async function fetchAdminPosts(): Promise<AdminPost[]> {
  return (await request<{ posts: AdminPost[] }>('GET', '/posts')).posts;
}

export async function fetchStats(range: StatsRange): Promise<StatsReport> {
  return request<StatsReport>('GET', `/stats?days=${range}`);
}

/** Dosyayı imzalı adrese doğrudan R2'ye yükler. */
async function putToStorage(url: string, blob: Blob, headers: Record<string, string>): Promise<void> {
  const response = await fetch(url, { method: 'PUT', headers, body: blob }).catch(() => null);
  if (!response?.ok) throw new AdminApiError('upload_incomplete');
}

async function uploadImage(image: PreparedImage): Promise<UploadedImage> {
  const ticket = await request<{
    id: string;
    uploadUrls: { full: string; thumb: string };
    headers: Record<string, string>;
  }>('POST', '/posts/uploads', { contentType: image.contentType });

  await Promise.all([
    putToStorage(ticket.uploadUrls.full, image.full, ticket.headers),
    putToStorage(ticket.uploadUrls.thumb, image.thumb, ticket.headers),
  ]);
  return { id: ticket.id, contentType: image.contentType, width: image.width, height: image.height };
}

export interface PostText {
  title: LocalizedText;
  content: LocalizedText;
}

/** `id` yoksa yeni yazı eklenir (görsel zorunlu), varsa güncellenir (görsel verilirse değişir). */
export async function savePost(id: string | null, text: PostText, image: PreparedImage | null): Promise<AdminPost> {
  const data = { ...text, ...(image && { image: await uploadImage(image) }) };
  const { post } = id
    ? await request<{ post: AdminPost }>('PATCH', `/posts/${id}`, data)
    : await request<{ post: AdminPost }>('POST', '/posts', data);
  return post;
}

export async function deletePost(id: string): Promise<void> {
  await request('DELETE', `/posts/${id}`);
}
