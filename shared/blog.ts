// Blog sözleşmesi: sınırlar ve veri tipleri. Arayüz ve `server/` birlikte kullanır.

export const TITLE_MAX = 160;
export const CONTENT_MAX = 20_000;
const EXCERPT_LENGTH = 360;

/** Görsel tarayıcıda bu iki boyuta küçültülür. Sunucu sınırı 4096 px'tir. */
export const IMAGE_SIZES = { fullMaxEdge: 1920, thumbMaxEdge: 720, quality: { full: 0.86, thumb: 0.8 } };

export const IMAGE_FORMATS = { 'image/webp': 'webp', 'image/jpeg': 'jpg' } as const;
export type ImageContentType = keyof typeof IMAGE_FORMATS;

export interface LocalizedText {
  tr: string;
  /** Boşsa İngilizce sitede Türkçe metin gösterilir. */
  en: string;
}

/**
 * İngilizce metni girilmiş mi? Girilmemişse İngilizce adres Türkçe metni gösterir; arama motorlarına ayrı sayfa
 * olarak bildirilmez, canonical Türkçe adrese verilir.
 */
export function hasEnglish(content: LocalizedText): boolean {
  return content.en.trim() !== '';
}

export interface PostImage {
  url: string;
  thumbUrl: string;
  width: number;
  height: number;
}

/** Liste kartı: `GET /api/blog`. */
export interface PostSummary {
  id: string;
  slug: string;
  title: LocalizedText;
  excerpt: LocalizedText;
  image: PostImage;
  createdAt: string;
}

/** Yazı sayfası: `GET /api/blog/<slug>`. */
export interface Post extends PostSummary {
  content: LocalizedText;
}

/** Panelin gördüğü kayıt. */
export interface AdminPost {
  id: string;
  slug: string;
  title: LocalizedText;
  content: LocalizedText;
  image: PostImage;
  createdAt: string;
  updatedAt: string;
}

/** Yeni yüklenen görselin kayda bildirilen bilgisi. `id`, yükleme adresiyle birlikte sunucudan gelir. */
export interface UploadedImage {
  id: string;
  contentType: ImageContentType;
  width: number;
  height: number;
}

/** İçeriğin ilk satırlarından kısa özet; kelime ortasında kesilmez. */
export function toExcerpt(content: string): string {
  const text = content.replace(/\s+/g, ' ').trim();
  if (text.length <= EXCERPT_LENGTH) return text;
  const cut = text.slice(0, EXCERPT_LENGTH);
  return `${cut.slice(0, cut.lastIndexOf(' ') || EXCERPT_LENGTH)}…`;
}
