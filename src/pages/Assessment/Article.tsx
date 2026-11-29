import { useRef } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { gsap, MEDIA, useGSAP } from '../../animations/gsap';
import { revealOnScroll } from '../../animations/reveal';
import { CONTACT } from '../../content/contact';
import { SITE } from '../../content/site';
import styles from './Article.module.css';

const CHANGES = ['singleRisk', 'frequency', 'density', 'warning'] as const;
const OUTCOMES = ['within', 'above', 'continuity'] as const;

/** Metin içindeki `<sub>` etiketli simgeleri alt simge olarak yazar. */
function Rich({ i18nKey }: { i18nKey: RichKey }) {
  const { t } = useTranslation('risk');
  return <Trans t={t} i18nKey={i18nKey} components={{ sub: <sub /> }} />;
}

type RichKey =
  | `article.changes.items.${(typeof CHANGES)[number]}.${'title' | 'text'}`
  | `article.design.items.${(typeof OUTCOMES)[number]}`
  | 'article.method.formulaText';

/** IEC 62305-2:2024 risk analizini anlatan bilgilendirme yazısı. */
export function Article() {
  const { t } = useTranslation('risk');
  const rootRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      gsap.matchMedia().add(MEDIA.motion, revealOnScroll);
    },
    { scope: rootRef },
  );

  return (
    <article ref={rootRef} className={styles.article} aria-labelledby="article-title">
      <header className={styles.block} data-reveal>
        <h2 id="article-title" className={styles.title}>
          {t('article.title')}
        </h2>
        <div className={styles.content}>
          <p>{t('article.intro.question')}</p>
          <p>{t('article.intro.body')}</p>
        </div>
      </header>

      <section className={styles.block} data-reveal>
        <h3 className={styles.subtitle}>{t('article.changes.title')}</h3>
        <div className={styles.content}>
          <ul className={styles.cards}>
            {CHANGES.map((item) => (
              <li key={item}>
                <strong>
                  <Rich i18nKey={`article.changes.items.${item}.title`} />
                </strong>{' '}
                <Rich i18nKey={`article.changes.items.${item}.text`} />
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className={styles.block} data-reveal>
        <h3 className={styles.subtitle}>{t('article.method.title')}</h3>
        <div className={styles.content}>
          <p>{t('article.method.intro')}</p>
          <p>{t('article.method.formulaIntro')}</p>
          {/* Matematik simgeleri dile bağlı değildir. */}
          <p className={styles.formula}>
            N<sub>D</sub> = N<sub>SG</sub> × A<sub>D</sub> × C<sub>D</sub> × 10<sup>−6</sup>
          </p>
          <p>
            <Rich i18nKey="article.method.formulaText" />
          </p>
          <p>{t('article.method.factors')}</p>
        </div>
      </section>

      <section className={styles.block} data-reveal>
        <h3 className={styles.subtitle}>{t('article.design.title')}</h3>
        <div className={styles.content}>
          <ul>
            {OUTCOMES.map((item) => (
              <li key={item}>
                <Rich i18nKey={`article.design.items.${item}`} />
              </li>
            ))}
          </ul>
          <p>{t('article.design.text')}</p>
        </div>
      </section>

      <footer className={`${styles.block} ${styles.closing}`} data-reveal>
        <div className={styles.content}>
          <p>{t('article.closing.service', { brand: SITE.brand })}</p>
          <p>
            <Trans
              t={t}
              i18nKey="article.closing.contact"
              values={{ email: CONTACT.email.display }}
              components={{ mail: <a href={CONTACT.email.href} /> }}
            />
          </p>
        </div>
      </footer>
    </article>
  );
}
