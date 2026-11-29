import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';
import button from '../../components/ui/Button.module.css';
import eyebrow from '../../components/ui/Eyebrow.module.css';
import { ScrubText } from '../../components/ui/ScrubText';
import { ROUTES } from '../../content/navigation';
import { getLocaleFromPathname } from '../../i18n/locale';
import styles from './Intro.module.css';

/** Kaydırdıkça aydınlanan tanıtım metni. */
export function Intro() {
  const { t } = useTranslation();
  const locale = getLocaleFromPathname(useLocation().pathname);

  return (
    <section className={styles.intro} aria-labelledby="intro-title">
      <h2 id="intro-title" className={eyebrow.eyebrow}>
        {t('home.intro.eyebrow')}
      </h2>
      <ScrubText className={styles.text} text={t('home.intro.text')} />
      <Link className={button.ghost} to={ROUTES.about[locale]}>
        {t('home.intro.action')}
      </Link>
    </section>
  );
}
