// Sayfa başı (`<head>`) SEO verileri: başlık, açıklama, canonical, hreflang, Open Graph ve yapısal veri (JSON-LD).
// Hem derlemede (her sayfanın HTML'i, `scripts/vite-seo-pages.ts`) hem tarayıcıda (`applyHead.ts`) kullanılır; bu
// yüzden DOM'a dokunmaz ve göreli importlar `.ts` uzantılıdır (derleme betiği Node kurallarıyla tip denetlenir).
import type { Post } from '../../shared/blog.ts';
import { hasEnglish } from '../../shared/blog.ts';
import { alternatesFor, type SitemapAlternate } from '../../shared/sitemap.ts';
import { CONTACT } from '../content/contact.ts';
import { IMAGES } from '../content/images.ts';
import { getPostPath, isProductKey, isServiceId, type RouteKey, ROUTES } from '../content/navigation.ts';
import { absoluteUrl, SITE } from '../content/site.ts';
import { DEFAULT_LOCALE, type Locale } from '../i18n/locale.ts';
import type common from '../locales/tr/common.json';

export type Messages = typeof common;
type JsonLd = Record<string, unknown>;

export interface HeadData {
  locale: Locale;
  title: string;
  description: string;
  /** `null`: sayfa dizine eklenmez (`noindex`), ör. bulunamayan adres. */
  canonical: string | null;
  alternates: readonly SitemapAlternate[];
  ogType: 'website' | 'article';
  image: { url: string; alt: string };
  /** `@graph` içine konan düğümler. */
  jsonLd: readonly JsonLd[];
}

/** `<head>` içine eklenecek etiketler. Hepsi `data-seo` taşır; tarayıcıda sayfa değişince silinip yeniden yazılır. */
export interface HeadTag {
  tag: 'link' | 'meta' | 'script';
  attrs: Readonly<Record<string, string>>;
  text?: string;
}

const OG_LOCALES: Record<Locale, string> = { tr: 'tr_TR', en: 'en_US' };
const ORGANIZATION_ID = `${SITE.url}/#organization`;
const WEBSITE_ID = `${SITE.url}/#website`;

const fill = (text: string) => text.replaceAll('{{brand}}', SITE.brand);

function pageUrls(paths: Readonly<Record<Locale, string>>): Record<Locale, string> {
  return { tr: absoluteUrl(paths.tr), en: absoluteUrl(paths.en) };
}

function defaultImage(m: Messages): HeadData['image'] {
  return { url: absoluteUrl(IMAGES.risk.src), alt: m.services.risk.imageAlt };
}

/** Firma bilgisi; her sayfada aynı `@id` ile yer alır. */
function organization(): JsonLd {
  return {
    '@type': 'LocalBusiness',
    '@id': ORGANIZATION_ID,
    name: SITE.brand,
    url: absoluteUrl('/'),
    logo: absoluteUrl(SITE.logo.src),
    image: absoluteUrl(SITE.logo.src),
    email: CONTACT.email.display,
    telephone: CONTACT.phone.href.replace(/^tel:/, ''),
    address: {
      '@type': 'PostalAddress',
      streetAddress: CONTACT.address.street.join(' '),
      addressLocality: CONTACT.address.locality,
      addressRegion: CONTACT.address.region,
      addressCountry: CONTACT.address.country,
    },
  };
}

function website(): JsonLd {
  return {
    '@type': 'WebSite',
    '@id': WEBSITE_ID,
    name: SITE.brand,
    url: absoluteUrl('/'),
    inLanguage: ['tr', 'en'],
    publisher: { '@id': ORGANIZATION_ID },
  };
}

function breadcrumb(items: ReadonlyArray<{ name: string; url: string }>): JsonLd {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

/** Menüdeki ve hizmetlerdeki sabit sayfalar. */
export function getRouteHead(key: RouteKey, locale: Locale, m: Messages): HeadData {
  const urls = pageUrls(ROUTES[key]);
  const meta = m.meta[key];
  const description = fill(meta.description);
  const crumb = (name: string, routeKey: RouteKey) => ({ name, url: absoluteUrl(ROUTES[routeKey][locale]) });
  const home = crumb(m.nav.items.home, 'home');

  const jsonLd: JsonLd[] = [organization()];
  if (key === 'home') {
    jsonLd.push(website());
  } else if (isServiceId(key)) {
    jsonLd.push(breadcrumb([home, crumb(m.nav.items.services, 'services'), crumb(m.services[key].title, key)]));
    jsonLd.push({
      '@type': 'Service',
      name: m.services[key].title,
      description,
      url: urls[locale],
      provider: { '@id': ORGANIZATION_ID },
    });
  } else if (isProductKey(key)) {
    const products = crumb(m.nav.items.products, 'products');
    const brand = key === 'products' ? [] : [crumb(m.catalog.brands[key].title, key)];
    jsonLd.push(breadcrumb([home, products, ...brand]));
  } else {
    jsonLd.push(breadcrumb([home, crumb(m.nav.items[key], key)]));
  }

  return {
    locale,
    title: fill(meta.title),
    description,
    canonical: urls[locale],
    alternates: alternatesFor(urls, DEFAULT_LOCALE),
    ogType: 'website',
    image: defaultImage(m),
    jsonLd,
  };
}

/** Blog yazısı. İngilizcesi girilmemiş yazının İngilizce adresi Türkçe adrese canonical verir. */
export function getPostHead(post: Post, locale: Locale, m: Messages): HeadData {
  const urls = pageUrls({ tr: getPostPath(post.slug, 'tr'), en: getPostPath(post.slug, 'en') });
  const english = hasEnglish(post.content);
  const language: Locale = english ? locale : 'tr';
  const title = post.title[language] || post.title.tr;
  const description = post.excerpt[language] || post.excerpt.tr;
  const canonical = urls[language];
  const image = { url: absoluteUrl(post.image.url), alt: title };

  return {
    locale,
    title: `${title} | ${SITE.brand}`,
    description,
    canonical,
    alternates: english ? alternatesFor(urls, DEFAULT_LOCALE) : [],
    ogType: 'article',
    image,
    jsonLd: [
      organization(),
      breadcrumb([
        { name: m.nav.items.home, url: absoluteUrl(ROUTES.home[locale]) },
        { name: m.nav.items.blog, url: absoluteUrl(ROUTES.blog[locale]) },
        { name: title, url: canonical },
      ]),
      {
        '@type': 'BlogPosting',
        headline: title,
        description,
        image: image.url,
        datePublished: post.createdAt,
        inLanguage: language,
        url: canonical,
        mainEntityOfPage: canonical,
        author: { '@id': ORGANIZATION_ID },
        publisher: { '@id': ORGANIZATION_ID },
      },
    ],
  };
}

/** Bulunamayan adres: dizine eklenmez. */
export function getNotFoundHead(locale: Locale, m: Messages): HeadData {
  return {
    locale,
    title: fill(m.meta.notFound.title),
    description: fill(m.meta.notFound.description),
    canonical: null,
    alternates: [],
    ogType: 'website',
    image: defaultImage(m),
    jsonLd: [],
  };
}

export function getHeadTags(head: HeadData): HeadTag[] {
  const meta = (attrs: Record<string, string>): HeadTag => ({ tag: 'meta', attrs });
  const tags: HeadTag[] = [];

  if (head.canonical) tags.push({ tag: 'link', attrs: { rel: 'canonical', href: head.canonical } });
  else tags.push(meta({ name: 'robots', content: 'noindex' }));

  for (const { hreflang, href } of head.alternates) {
    tags.push({ tag: 'link', attrs: { rel: 'alternate', hreflang, href } });
  }

  tags.push(
    meta({ property: 'og:type', content: head.ogType }),
    meta({ property: 'og:site_name', content: SITE.brand }),
    meta({ property: 'og:title', content: head.title }),
    meta({ property: 'og:description', content: head.description }),
    meta({ property: 'og:locale', content: OG_LOCALES[head.locale] }),
    meta({ property: 'og:image', content: head.image.url }),
    meta({ property: 'og:image:alt', content: head.image.alt }),
    meta({ name: 'twitter:card', content: 'summary_large_image' }),
  );
  if (head.canonical) tags.push(meta({ property: 'og:url', content: head.canonical }));

  if (head.jsonLd.length > 0) {
    const graph = { '@context': 'https://schema.org', '@graph': head.jsonLd };
    // `<` kaçırılır: metin içindeki `</script>` etiketi kapatamaz.
    tags.push({
      tag: 'script',
      attrs: { type: 'application/ld+json' },
      text: JSON.stringify(graph).replace(/</g, '\\u003c'),
    });
  }
  return tags;
}
