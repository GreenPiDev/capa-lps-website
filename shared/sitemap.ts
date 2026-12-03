// Site haritası (sitemaps.org) XML'i. Sayfaların haritasını derleme (`scripts/vite-seo-pages.ts`), blog yazılarınınkini
// sunucu (`server/sitemap.ts`) üretir; ikisi de bu biçimi kullanır.

export interface SitemapAlternate {
  hreflang: string;
  href: string;
}

export interface SitemapEntry {
  /** Tam adres. */
  loc: string;
  /** Aynı sayfanın diğer dillerdeki adresleri, kendisi dahil. */
  alternates: readonly SitemapAlternate[];
  /** ISO tarih; yalnızca gerçekten bilinen değişiklik tarihi yazılır. */
  lastmod?: string;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function renderSitemap(entries: readonly SitemapEntry[]): string {
  const urls = entries.map(({ loc, alternates, lastmod }) => {
    const lines = [`    <loc>${escapeXml(loc)}</loc>`];
    if (lastmod) lines.push(`    <lastmod>${escapeXml(lastmod)}</lastmod>`);
    for (const { hreflang, href } of alternates) {
      lines.push(`    <xhtml:link rel="alternate" hreflang="${escapeXml(hreflang)}" href="${escapeXml(href)}"/>`);
    }
    return `  <url>\n${lines.join('\n')}\n  </url>`;
  });
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...urls,
    '</urlset>',
    '',
  ].join('\n');
}

/**
 * Dil → tam adres eşlemesinden hreflang listesi. `x-default`, dili eşleşmeyen ziyaretçiye gösterilecek adrestir
 * (varsayılan dil). Sayfa başındaki `<link rel="alternate">` etiketleri de bu listeden üretilir.
 */
export function alternatesFor(urls: Readonly<Record<string, string>>, defaultLocale: string): SitemapAlternate[] {
  const list = Object.entries(urls).map(([hreflang, href]) => ({ hreflang, href }));
  const fallback = urls[defaultLocale];
  return fallback ? [...list, { hreflang: 'x-default', href: fallback }] : list;
}
