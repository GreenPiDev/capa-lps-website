import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';
import { Button } from '../../components/ui/Button';
import { Picture } from '../../components/ui/Picture';
import { IMAGES } from '../../content/images';
import { ROUTES, type ServiceId } from '../../content/navigation';
import { getLocaleFromPathname } from '../../i18n/locale';
import styles from './AboutScope.module.css';

const SCOPE = [
  { id: 'external', image: IMAGES.earthing, services: ['system', 'earthing'] },
  { id: 'internal', image: IMAGES.spd, services: ['spd'] },
  { id: 'control', image: IMAGES.install, services: ['field', 'measurement'] },
] as const satisfies ReadonlyArray<{ id: string; image: unknown; services: readonly ServiceId[] }>;

/** Üç hizmet alanı; her kart ilgili hizmet sayfalarına bağlanır. */
export function AboutScope() {
  const { t } = useTranslation();
  const locale = getLocaleFromPathname(useLocation().pathname);

  return (
    <section className={styles.scope} aria-labelledby="about-scope">
      <div className={styles.head} data-reveal>
        <h2 id="about-scope" className={styles.title}>
          {t('about.scope.title')}
        </h2>
        <Button variant="ghost" to={ROUTES.services[locale]}>
          {t('about.scope.all')}
        </Button>
      </div>
      <ul className={styles.list}>
        {SCOPE.map(({ id, image, services }) => (
          <li key={id} className={styles.card} data-reveal>
            <div className={styles.frame}>
              <Picture className={styles.image} image={image} alt="" sizes="(min-width: 900px) 33vw, 100vw" />
            </div>
            <div className={styles.body}>
              <h3 className={styles.cardTitle}>{t(`about.scope.items.${id}.title`)}</h3>
              <p className={styles.text}>{t(`about.scope.items.${id}.text`)}</p>
              <ul className={styles.links}>
                {services.map((service) => (
                  <li key={service}>
                    <Link className={styles.link} to={ROUTES[service][locale]}>
                      {t(`services.${service}.title`)}
                      <span aria-hidden="true">→</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
