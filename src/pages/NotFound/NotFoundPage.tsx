import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';
import { PageHero } from '../../components/layout/PageHero/PageHero';
import button from '../../components/ui/Button.module.css';
import { ROUTES } from '../../content/navigation';
import { getLocaleFromPathname } from '../../i18n/locale';
import styles from './NotFoundPage.module.css';

export function NotFoundPage() {
  const { t } = useTranslation();
  const locale = getLocaleFromPathname(useLocation().pathname);

  return (
    <>
      <PageHero eyebrow={t('notFound.eyebrow')} title={t('notFound.title')} lead={t('notFound.lead')} />
      <div className={styles.section}>
        <Link className={button.primary} to={ROUTES.home[locale]}>
          {t('notFound.action')}
        </Link>
      </div>
    </>
  );
}
