import { handleAdminRequest } from './admin/handler.js';
import { handlePublicBlog } from './blog.js';
import { apiError } from './http.js';

/**
 * Yönetim paneli ve blog isteklerinin ortak girişi. Vercel'de `api/admin.ts` ve `api/blog.ts`, geliştirme
 * sunucusunda Vite eklentisi (`server/vite-api.ts`) buraya bağlanır. Beklenmeyen hatalar ayrıntı sızdırmadan 500 döner.
 */
export async function handleApiRequest(request: Request): Promise<Response> {
  const pathname = new URL(request.url).pathname.replace(/\/+$/, '');
  try {
    if (pathname === '/api/blog' || pathname.startsWith('/api/blog/')) return await handlePublicBlog(request, pathname);
    if (pathname === '/api/admin' || pathname.startsWith('/api/admin/')) return await handleAdminRequest(request);
    return apiError('not_found', 404);
  } catch (cause) {
    console.error(cause);
    return apiError('server_error', 500);
  }
}
