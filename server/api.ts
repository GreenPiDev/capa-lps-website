import { handleAdminRequest } from './admin/handler.js';
import { handlePublicBlog } from './blog.js';
import { handleCatalog, isCatalogPath } from './catalog.js';
import { apiError } from './http.js';
import { BLOG_SITEMAP_PATH, handleBlogSitemap } from './sitemap.js';
import { handleStatsCollect } from './stats/collect.js';

/**
 * Yönetim paneli, blog, blog site haritası, katalog ve istatistik isteklerinin ortak girişi. Vercel'de `api/admin.ts`, `api/blog.ts`, `api/catalog.ts`, `api/stats.ts`, geliştirme
 * sunucusunda Vite eklentisi (`server/vite-api.ts`) buraya bağlanır. Beklenmeyen hatalar ayrıntı sızdırmadan 500 döner.
 */
export async function handleApiRequest(request: Request): Promise<Response> {
  const pathname = new URL(request.url).pathname.replace(/\/+$/, '');
  try {
    // `vercel.json`, `/sitemap-blog.xml` adresini `api/blog.ts` işlevine yönlendirir; istek özgün yolu taşır.
    if (pathname === BLOG_SITEMAP_PATH) return await handleBlogSitemap(request);
    if (pathname === '/api/blog' || pathname.startsWith('/api/blog/')) return await handlePublicBlog(request, pathname);
    if (pathname === '/api/stats') return await handleStatsCollect(request);
    // `vercel.json`, `/catalog/*` adreslerini `api/catalog.ts` işlevine yönlendirir; istek özgün yolu taşır.
    if (isCatalogPath(pathname)) return await handleCatalog(request, pathname);
    if (pathname === '/api/admin' || pathname.startsWith('/api/admin/')) return await handleAdminRequest(request);
    return apiError('not_found', 404);
  } catch (cause) {
    console.error(cause);
    return apiError('server_error', 500);
  }
}
