import { useTranslation } from 'react-i18next';
import { FlipBook } from '../../components/catalog/FlipBook';
import button from '../../components/ui/Button.module.css';
import eyebrow from '../../components/ui/Eyebrow.module.css';
import { CATALOG_PDFS } from '../../content/catalog';
import { type Locale, LOCALES } from '../../i18n/locale';
import { Closing } from '../../sections/Closing/Closing';
import styles from './ProductsPage.module.css';

export function ProductsPage() {
  const { t, i18n } = useTranslation();
  const locale = i18n.language as Locale;
  // Sayfanın dilindeki katalog önce ve vurgulu gösterilir.
  const downloads = [locale, ...LOCALES.filter((other) => other !== locale)];

  const heading = (
    <>
      <p className={`${eyebrow.eyebrow} ${styles.eyebrow}`}>{t('pages.products.eyebrow')}</p>
      <h1 className={styles.title}>{t('pages.products.title')}</h1>
      <p className={styles.lead}>{t('pages.products.lead')}</p>
    </>
  );

  const actions = (
    <ul className={styles.downloads}>
      {downloads.map((language) => {
        const pdf = CATALOG_PDFS[language];
        return (
          <li key={language}>
            <a
              className={language === locale ? button.primary : button.ghost}
              href={pdf.href}
              download={pdf.fileName}
            >
              <svg className={styles.icon} viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 4v11m0 0-5-5m5 5 5-5M5 20h14" />
              </svg>
              <span className={styles.label}>
                {t(`catalog.download.${language}`)}
                <small className={styles.size}>{t('catalog.fileInfo', { size: pdf.megabytes })}</small>
              </span>
            </a>
          </li>
        );
      })}
    </ul>
  );

  return (
    <>
      <section className={styles.catalog}>
        <FlipBook locale={locale} heading={heading} actions={actions} />
      </section>

      <Closing />
    </>
  );
}
