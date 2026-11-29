import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';
import eyebrow from '../../components/ui/Eyebrow.module.css';
import { ROUTES, type ServiceId } from '../../content/navigation';
import { SERVICES } from '../../content/services';
import { getLocaleFromPathname } from '../../i18n/locale';
import styles from './OtherServices.module.css';

export function OtherServices({ current }: { current: ServiceId }) {
  const { t } = useTranslation();
  const locale = getLocaleFromPathname(useLocation().pathname);

  return (
    <nav className={styles.section} aria-labelledby="other-services-title">
      <h2 id="other-services-title" className={eyebrow.onLight}>
        {t('servicePage.others')}
      </h2>
      <ul className={styles.list}>
        {SERVICES.filter(({ id }) => id !== current).map(({ id }) => (
          <li key={id}>
            <Link className={styles.link} to={ROUTES[id][locale]}>
              {t(`services.${id}.title`)}
              <span aria-hidden="true">→</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
