import { useEffect, useLayoutEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Outlet, useLocation } from 'react-router';
import { useSiteStats } from '../../analytics/useSiteStats';
import { ScrollTrigger } from '../../animations/gsap';
import {
  getPostSlug,
  getRouteId,
  getRouteKey,
  isProductKey,
  MAIN_CONTENT_ID,
  PRODUCT_KEYS,
} from '../../content/navigation';
import { getLocaleFromPathname } from '../../i18n/locale';
import { SmoothScrollProvider } from '../../providers/SmoothScrollProvider';
import { applyHead } from '../../seo/applyHead';
import { getNotFoundHead, getRouteHead } from '../../seo/head';
import { SEO_MESSAGES } from '../../seo/messages';
import { CustomCursor } from './CustomCursor/CustomCursor';
import { Footer } from './Footer/Footer';
import { Header } from './Header/Header';
import { PageTransition } from './PageTransition/PageTransition';
import { Preloader } from './Preloader/Preloader';
import { WhatsAppButton } from './WhatsAppButton/WhatsAppButton';
import styles from './RootLayout.module.css';

export function RootLayout() {
  const { t, i18n } = useTranslation();
  const { pathname } = useLocation();
  const locale = getLocaleFromPathname(pathname);
  const routeKey = getRouteKey(pathname);
  const routeId = getRouteId(pathname);
  const isPost = getPostSlug(pathname) !== null;
  const mainRef = useRef<HTMLElement>(null);
  const previousRouteRef = useRef(routeId);

  useSiteStats(routeKey, locale);

  // Dilin tek doğruluk kaynağı adrestir.
  useLayoutEffect(() => {
    if (i18n.language !== locale) void i18n.changeLanguage(locale);
    document.documentElement.lang = locale;
  }, [i18n, locale]);

  // Yazı sayfası başını yazı gelince kendisi yazar (`PostPage`), o ana kadar blog sayfasınınki durur.
  useEffect(() => {
    const messages = SEO_MESSAGES[locale];
    const key = routeKey ?? (isPost ? 'blog' : null);
    applyHead(key ? getRouteHead(key, locale, messages) : getNotFoundHead(locale, messages));
  }, [locale, routeKey, isPost]);

  // Sayfa veya dil değişince kaydırma tetikleyicileri, yeni yerleşime göre sıralanıp yeniden hesaplanır.
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      ScrollTrigger.sort();
      ScrollTrigger.refresh();
    });
    return () => cancelAnimationFrame(frame);
  }, [routeId, i18n.language]);

  // Sayfa değişince odak yeni içeriğe taşınır (ekran okuyucu ve klavye kullanımı için).
  useEffect(() => {
    const previous = previousRouteRef.current;
    if (previous === routeId) return;
    previousRouteRef.current = routeId;
    // Ürün sekmeleri arasında odak sekmede kalır.
    if (isProductKey(routeKey) && PRODUCT_KEYS.some((key) => key === previous)) return;
    mainRef.current?.focus({ preventScroll: true });
  }, [routeId, routeKey]);

  return (
    <SmoothScrollProvider routeId={routeId}>
      <a className={styles.skipLink} href={`#${MAIN_CONTENT_ID}`}>
        {t('a11y.skipToContent')}
      </a>
      <Header />
      <main ref={mainRef} id={MAIN_CONTENT_ID} className={styles.main} tabIndex={-1}>
        {/* SplitText DOM'u değiştirdiği için React bu metinleri yerinde güncelleyemez; sayfa, metinlerin dili
            değiştiği anda yeniden oluşturulur. Anahtar adresteki dil olamaz, çünkü çeviri adresten sonra değişir. */}
        <Outlet key={i18n.language} />
      </main>
      <Footer />
      <WhatsAppButton />
      <PageTransition />
      <Preloader />
      <CustomCursor />
    </SmoothScrollProvider>
  );
}
