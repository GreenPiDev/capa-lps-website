import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import type { Plugin } from 'vite';
import { renderSitemap } from '../shared/sitemap.ts';
import { ROUTE_KEYS, ROUTES } from '../src/content/navigation.ts';
import { absoluteUrl } from '../src/content/site.ts';
import { LOCALES } from '../src/i18n/locale.ts';
import enCommon from '../src/locales/en/common.json' with { type: 'json' };
import trCommon from '../src/locales/tr/common.json' with { type: 'json' };
import { getHeadTags, getNotFoundHead, getRouteHead, type HeadData, type HeadTag, type Messages } from '../src/seo/head.ts';

/**
 * Derleme sonunda, `dist/index.html` kalıbından her sayfa ve dil için ayrı HTML üretir. Böylece arama motorları ve
 * bağlantı önizlemeleri JavaScript çalıştırmadan doğru başlığı, açıklamayı, canonical/hreflang etiketlerini ve
 * yapısal veriyi görür. Sayfa içeriğini React yine tarayıcıda çizer.
 *
 * - `/about` → `dist/about.html` (`vercel.json` içindeki `cleanUrls` ile uzantısız sunulur)
 * - `app-shell.html`: derlemede bilinmeyen sayfaların (blog yazıları, yönetim paneli) kalıbı; canonical içermez.
 * - `404.html`: eşleşmeyen her adres; Vercel 404 durum koduyla sunar.
 * - `sitemap.xml` (sabit sayfalar) ve `robots.txt`. Blog yazılarının haritası sunucudadır (`server/sitemap.ts`).
 */
const MESSAGES: Record<(typeof LOCALES)[number], Messages> = { tr: trCommon, en: enCommon };
const SHELL_FILE = 'app-shell.html';

function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function renderTag({ tag, attrs, text }: HeadTag): string {
  const attributes = Object.entries(attrs)
    .map(([name, value]) => ` ${name}="${escapeHtml(value)}"`)
    .join('');
  return tag === 'script' ? `<script${attributes} data-seo>${text ?? ''}</script>` : `<${tag}${attributes} data-seo />`;
}

/** Kalıpta değiştirilecek yer bulunamazsa derleme durur; sessizce eksik sayfa üretilmez. */
function replaceOnce(html: string, pattern: RegExp, replacement: string): string {
  if (!pattern.test(html)) throw new Error(`SEO sayfaları: index.html içinde ${pattern} bulunamadı.`);
  return html.replace(pattern, () => replacement);
}

function renderPage(template: string, head: HeadData): string {
  let html = replaceOnce(template, /<html lang="[^"]*"/, `<html lang="${head.locale}"`);
  html = replaceOnce(html, /<title>[^<]*<\/title>/, `<title>${escapeHtml(head.title)}</title>`);
  html = replaceOnce(
    html,
    /<meta name="description" content="[^"]*"\s*\/?>/,
    `<meta name="description" content="${escapeHtml(head.description)}" />`,
  );
  const tags = getHeadTags(head).map((tag) => `    ${renderTag(tag)}`).join('\n');
  return replaceOnce(html, /\s*<\/head>/, `\n${tags}\n  </head>`);
}

function fileForPath(path: string): string {
  return path === '/' ? 'index.html' : `${path.slice(1)}.html`;
}

function renderRobots(): string {
  return [
    'User-agent: *',
    'Disallow: /api/admin',
    '',
    `Sitemap: ${absoluteUrl('/sitemap.xml')}`,
    `Sitemap: ${absoluteUrl('/sitemap-blog.xml')}`,
    '',
  ].join('\n');
}

function renderPagesSitemap(): string {
  return renderSitemap(
    ROUTE_KEYS.flatMap((key) =>
      LOCALES.map((locale) => {
        const head = getRouteHead(key, locale, MESSAGES[locale]);
        return { loc: head.canonical ?? absoluteUrl(ROUTES[key][locale]), alternates: head.alternates };
      }),
    ),
  );
}

/**
 * `vercel.json` yönlendirmelerini denetler: hedef bugünkü bir sayfa adresi olmalı, kaynak bugünkü bir adresi
 * gölgelememeli. Adres değişip yönlendirme unutulursa veya yanlış yazılırsa derleme durur.
 */
async function checkRedirects(root: string): Promise<void> {
  const config: unknown = JSON.parse(await readFile(join(root, 'vercel.json'), 'utf8'));
  const redirects =
    typeof config === 'object' && config !== null && 'redirects' in config && Array.isArray(config.redirects)
      ? (config.redirects as Array<{ source?: unknown; destination?: unknown }>)
      : [];
  const paths = new Set<string>(ROUTE_KEYS.flatMap((key) => LOCALES.map((locale) => ROUTES[key][locale])));
  const problems = redirects.flatMap(({ source, destination }) => {
    const errors: string[] = [];
    if (typeof destination !== 'string' || !paths.has(destination)) errors.push(`hedef sayfa yok: ${String(destination)}`);
    if (typeof source === 'string' && paths.has(source)) errors.push(`kaynak bugünkü bir sayfa: ${source}`);
    return errors;
  });
  if (problems.length > 0) throw new Error(`vercel.json yönlendirmeleri:\n${problems.join('\n')}`);
}

export function seoPagesPlugin(): Plugin {
  let root = '';
  let outDir = '';
  let isBuild = false;
  return {
    name: 'capa-seo-pages',
    configResolved(config) {
      root = config.root;
      outDir = resolve(config.root, config.build.outDir);
      isBuild = config.command === 'build';
    },
    // Geliştirme sunucusu da site haritasını ve robots.txt dosyasını sunar (yayındakiyle aynı içerik).
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const path = req.url?.split('?')[0];
        const body = path === '/sitemap.xml' ? renderPagesSitemap() : path === '/robots.txt' ? renderRobots() : null;
        if (body === null) return next();
        res.setHeader('Content-Type', path === '/robots.txt' ? 'text/plain; charset=utf-8' : 'application/xml; charset=utf-8');
        res.end(body);
      });
    },
    async buildStart() {
      if (isBuild) await checkRedirects(root);
    },
    async closeBundle() {
      if (!isBuild) return;
      const template = await readFile(join(outDir, 'index.html'), 'utf8');
      const files = new Map<string, string>();

      // Kalıp dosyalar, sayfalar `index.html`'in üzerine yazılmadan önce üretilir.
      files.set(SHELL_FILE, template);
      files.set('404.html', renderPage(template, getNotFoundHead('tr', MESSAGES.tr)));
      for (const key of ROUTE_KEYS) {
        for (const locale of LOCALES) {
          files.set(fileForPath(ROUTES[key][locale]), renderPage(template, getRouteHead(key, locale, MESSAGES[locale])));
        }
      }
      files.set('sitemap.xml', renderPagesSitemap());
      files.set('robots.txt', renderRobots());

      for (const [file, content] of files) {
        const target = join(outDir, file);
        await mkdir(dirname(target), { recursive: true });
        await writeFile(target, content);
      }
    },
  };
}
