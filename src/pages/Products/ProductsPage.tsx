import { useLayoutEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router';
import { ScrollTrigger } from '../../animations/gsap';
import { CatalogShelf } from '../../components/catalog/CatalogShelf';
import { FlipBook } from '../../components/catalog/FlipBook';
import button from '../../components/ui/Button.module.css';
import eyebrow from '../../components/ui/Eyebrow.module.css';
import { getBrandLogo } from '../../content/brandLogos';
import { BRAND_NAMES, getCatalog } from '../../content/catalog';
import { CITEL_SHELF } from '../../content/citel';
import { type ProductKey, ROUTES } from '../../content/navigation';
import { useSmoothScroll } from '../../hooks/useSmoothScroll';
import type { Locale } from '../../i18n/locale';
import { Closing } from '../../sections/Closing/Closing';
import styles from './ProductsPage.module.css';
import { ProductTabs } from './ProductTabs';

/**
 * Her sekme aynı düzeni kullanır: başlık, indirme düğmeleri ve sayfa çevirmeli katalog. Birden fazla kataloğu
 * olan sekmede önce kapaklar görünür; seçilen katalog `?catalog=<slug>` adresiyle aynı düzende açılır.
 */
export function ProductsPage({ tab }: { tab: ProductKey }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language as Locale;
  const [searchParams] = useSearchParams();
  const lenisRef = useSmoothScroll();
  const shelf = tab === 'productsCitel' ? CITEL_SHELF : null;
  const selected = shelf?.find((item) => item.slug === searchParams.get('catalog'));
  const catalog = selected?.catalog ?? getCatalog(tab, locale);
  const logo = getBrandLogo(tab);
  const backRef = useRef<HTMLAnchorElement>(null);
  const slug = selected?.slug;
  const previousSlugRef = useRef(slug);

  // Katalog açılınca sayfanın başına, kapaklara dönülünce son bakılan kapağa gidilir; odak da oraya taşınır.
  useLayoutEffect(() => {
    const previous = previousSlugRef.current;
    if (previous === slug) return;
    previousSlugRef.current = slug;
    const card = slug ? null : document.querySelector<HTMLElement>(`[data-slug="${previous}"]`);
    if (!slug && !card) return;

    const top = card ? card.getBoundingClientRect().top + window.scrollY - window.innerHeight / 4 : 0;
    lenisRef.current?.resize();
    lenisRef.current?.scrollTo(top, { immediate: true, force: true });
    window.scrollTo(0, top);
    (card ?? backRef.current)?.focus({ preventScroll: true });
    ScrollTrigger.refresh();
  }, [slug, lenisRef]);

  const brandTitle = tab === 'products' ? t('pages.products.title') : t(`catalog.brands.${tab}.title`);
  const title = selected ? t(`catalog.citel.${selected.slug}`) : brandTitle;
  let lead = tab === 'products' ? t('pages.products.lead') : t(`catalog.brands.${tab}.lead`);
  // Seçili katalogda başlığın altında özgün ad durur; başlıkla aynıysa gösterilmez.
  if (selected) lead = selected.name === title ? '' : selected.name;

  const heading = (
    <>
      <p className={`${eyebrow.eyebrow} ${styles.eyebrow}`}>
        {selected ? BRAND_NAMES[tab] : t('pages.products.eyebrow')}
      </p>
      <h1 className={selected ? `${styles.title} ${styles.documentTitle}` : styles.title}>{title}</h1>
      {lead && <p className={styles.lead}>{lead}</p>}
    </>
  );

  const actions = (
    <ul className={styles.downloads}>
      {catalog?.downloads.map((pdf, index) => (
        <li key={pdf.language}>
          <a className={index === 0 ? button.primary : button.ghost} href={pdf.href} download={pdf.fileName}>
            <svg className={styles.icon} viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 4v11m0 0-5-5m5 5 5-5M5 20h14" />
            </svg>
            <span className={styles.label}>
              {t(`catalog.download.${pdf.language}`)}
              <small className={styles.size}>{t('catalog.fileInfo', { size: pdf.megabytes })}</small>
            </span>
          </a>
        </li>
      ))}
    </ul>
  );

  return (
    <>
      <section className={styles.catalog} data-document={Boolean(selected)}>
        {/* Süs amaçlıdır; marka adı sekmede ve başlıkta yazar. Sekme değişince önceki logo ekranda kalmaz. */}
        {logo && <img key={`logo-${tab}`} className={styles.watermark} src={logo} alt="" aria-hidden="true" />}
        <ProductTabs active={tab} locale={locale} />
        {selected && (
          <Link ref={backRef} className={styles.back} to={ROUTES[tab][locale]}>
            <span aria-hidden="true">←</span>
            {t('catalog.shelf.back')}
          </Link>
        )}
        {shelf && !selected ? (
          <CatalogShelf items={shelf} heading={heading} />
        ) : catalog ? (
          // Sekme veya katalog değişince kitap kapaktan başlar.
          <FlipBook key={`${tab}-${slug}`} catalog={catalog} heading={heading} actions={actions} />
        ) : (
          <div className={styles.pending}>
            {heading}
            <p className={styles.status}>{t('catalog.brand.pendingTitle')}</p>
            <p className={styles.note}>{t('catalog.brand.pendingText')}</p>
            <Link className={button.primary} to={ROUTES.contact[locale]}>
              {t('catalog.brand.contact')}
            </Link>
          </div>
        )}
      </section>

      <Closing />
    </>
  );
}
