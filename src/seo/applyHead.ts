import { getHeadTags, type HeadData } from './head';

/**
 * Sayfa başını tarayıcıda günceller. Sabit sayfaların HTML'i derlemede doğru etiketlerle üretilir; bu fonksiyon
 * site içi geçişlerde ve derlemede üretilemeyen sayfalarda (blog yazısı, bulunamayan adres) aynı etiketleri yazar.
 */
export function applyHead(head: HeadData): void {
  document.title = head.title;
  document.querySelector('meta[name="description"]')?.setAttribute('content', head.description);

  for (const element of document.head.querySelectorAll('[data-seo]')) element.remove();
  for (const { tag, attrs, text } of getHeadTags(head)) {
    const element = document.createElement(tag);
    for (const [name, value] of Object.entries(attrs)) element.setAttribute(name, value);
    element.setAttribute('data-seo', '');
    if (text) element.textContent = text;
    document.head.append(element);
  }
}
