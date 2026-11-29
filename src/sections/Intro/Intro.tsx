import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router';
import { scrubCurrent } from '../../animations/current';
import { gsap, MEDIA, useGSAP } from '../../animations/gsap';
import { Button } from '../../components/ui/Button';
import { CurrentRail } from '../../components/ui/CurrentRail';
import { ScrubText } from '../../components/ui/ScrubText';
import { ROUTES } from '../../content/navigation';
import { SITE } from '../../content/site';
import { getLocaleFromPathname } from '../../i18n/locale';
import styles from './Intro.module.css';

/** Kaydırdıkça aydınlanan tanıtım metni. */
export function Intro() {
  const { t } = useTranslation();
  const locale = getLocaleFromPathname(useLocation().pathname);
  const rootRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      gsap.matchMedia().add(MEDIA.motion, () => {
        const root = rootRef.current!;
        return scrubCurrent(root.querySelector('[data-axis]')!, { trigger: root });
      });
    },
    { scope: rootRef },
  );

  return (
    <section ref={rootRef} className={styles.intro} aria-label={SITE.brand}>
      <CurrentRail axis="down" className={styles.rail} />
      {/* Kelimeler akımın ucuyla aynı hizada aydınlanır. */}
      <ScrubText className={styles.text} text={t('home.intro.text')} start="top 70%" end="bottom 70%" />
      <Button variant="ghost" to={ROUTES.about[locale]}>
        {t('home.intro.action')}
      </Button>
    </section>
  );
}
