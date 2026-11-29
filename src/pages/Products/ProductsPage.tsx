import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { FlipBook } from '../../components/catalog/FlipBook';
import button from '../../components/ui/Button.module.css';
import eyebrow from '../../components/ui/Eyebrow.module.css';
import { getBrandLogo } from '../../content/brandLogos';
import { getCatalog } from '../../content/catalog';
import { type ProductKey, ROUTES } from '../../content/navigation';
import type { Locale } from '../../i18n/locale';
import { Closing } from '../../sections/Closing/Closing';
import styles from './ProductsPage.module.css';
import { ProductTabs } from './ProductTabs';

/** Her sekme aynı düzeni kullanır: başlık, indirme düğmeleri ve sayfa çevirmeli katalog. */
export function ProductsPage({ tab }: { tab: ProductKey }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language as Locale;
  const catalog = getCatalog(tab, locale);
  const logo = getBrandLogo(tab);

  const heading = (
    <>
      <p className={`${eyebrow.eyebrow} ${styles.eyebrow}`}>{t('pages.products.eyebrow')}</p>
      <h1 className={styles.title}>
        {tab === 'products' ? t('pages.products.title') : t(`catalog.brands.${tab}.title`)}
      </h1>
      <p className={styles.lead}>
        {tab === 'products' ? t('pages.products.lead') : t(`catalog.brands.${tab}.lead`)}
      </p>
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
      <section className={styles.catalog}>
        {/* Süs amaçlıdır; marka adı sekmede ve başlıkta yazar. Sekme değişince önceki logo ekranda kalmaz. */}
        {logo && <img key={`logo-${tab}`} className={styles.watermark} src={logo} alt="" aria-hidden="true" />}
        <ProductTabs active={tab} locale={locale} />
        {catalog ? (
          // Sekme değişince kitap kapaktan başlar.
          <FlipBook key={tab} catalog={catalog} heading={heading} actions={actions} />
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
