import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';
import { PageHero } from '../../components/layout/PageHero/PageHero';
import button from '../../components/ui/Button.module.css';
import { type MainKey, ROUTES } from '../../content/navigation';
import { getLocaleFromPathname } from '../../i18n/locale';
import styles from './UnderConstructionPage.module.css';

interface UnderConstructionPageProps {
  id: Extract<MainKey, 'blog'>;
}

/** İçeriği henüz hazır olmayan sayfaların görünümü. */
export function UnderConstructionPage({ id }: UnderConstructionPageProps) {
  const { t } = useTranslation();
  const locale = getLocaleFromPathname(useLocation().pathname);

  return (
    <>
      <PageHero eyebrow={t(`pages.${id}.eyebrow`)} title={t(`pages.${id}.title`)} lead={t(`pages.${id}.lead`)} />
      <section className={styles.section} aria-labelledby="under-construction-title">
        <div className={styles.notice}>
          <h2 id="under-construction-title" className={styles.title}>
            {t('underConstruction.title')}
          </h2>
          <p className={styles.text}>{t('underConstruction.text')}</p>
          <Link className={button.primary} to={ROUTES.contact[locale]}>
            {t('underConstruction.action')}
          </Link>
        </div>
      </section>
    </>
  );
}
