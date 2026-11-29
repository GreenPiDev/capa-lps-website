import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router';
import { PageHero } from '../../components/layout/PageHero/PageHero';
import { Button } from '../../components/ui/Button';
import { ROUTES } from '../../content/navigation';
import { getLocaleFromPathname } from '../../i18n/locale';
import styles from './NotFoundPage.module.css';

export function NotFoundPage() {
  const { t } = useTranslation();
  const locale = getLocaleFromPathname(useLocation().pathname);

  return (
    <>
      <PageHero title={t('notFound.title')} lead={t('notFound.lead')} />
      <div className={styles.section}>
        <Button to={ROUTES.home[locale]}>
          {t('notFound.action')}
        </Button>
      </div>
    </>
  );
}
