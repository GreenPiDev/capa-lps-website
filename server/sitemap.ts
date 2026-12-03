import { hasEnglish } from '../shared/blog.js';
import { alternatesFor, renderSitemap, type SitemapEntry } from '../shared/sitemap.js';
import { getPostPath } from '../src/content/navigation.js';
import { absoluteUrl } from '../src/content/site.js';
import { DEFAULT_LOCALE } from '../src/i18n/locale.js';
import { getStorage, readPosts } from './blog.js';

/** Sabit sayfaların haritası derlemede üretilir (`/sitemap.xml`); bu adres yalnızca blog yazılarını listeler. */
export const BLOG_SITEMAP_PATH = '/sitemap-blog.xml';

// Yeni yazının haritada görünmesi en geç bir saat sürer.
const SITEMAP_CACHE_CONTROL = 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400';

/**
 * `GET /sitemap-blog.xml`. İngilizcesi girilmemiş yazının yalnızca Türkçe adresi listelenir (İngilizce adresi Türkçeye
 * canonical verir). Depolama ayarlı değilse boş harita döner.
 */
export async function handleBlogSitemap(request: Request): Promise<Response> {
  const method = request.method.toUpperCase();
  if (method !== 'GET' && method !== 'HEAD') return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });

  const storage = getStorage();
  const posts = storage ? (await readPosts(storage)).posts : [];
  const entries: SitemapEntry[] = posts.flatMap((post) => {
    const tr = absoluteUrl(getPostPath(post.slug, 'tr'));
    if (!hasEnglish(post.content)) return [{ loc: tr, alternates: [], lastmod: post.updatedAt }];
    const urls = { tr, en: absoluteUrl(getPostPath(post.slug, 'en')) };
    const alternates = alternatesFor(urls, DEFAULT_LOCALE);
    return [
      { loc: urls.tr, alternates, lastmod: post.updatedAt },
      { loc: urls.en, alternates, lastmod: post.updatedAt },
    ];
  });

  return new Response(method === 'HEAD' ? null : renderSitemap(entries), {
    headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': SITEMAP_CACHE_CONTROL },
  });
}
