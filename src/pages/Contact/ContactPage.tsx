import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { gsap, MEDIA, useGSAP } from '../../animations/gsap';
import { revealOnScroll } from '../../animations/reveal';
import { PageHero } from '../../components/layout/PageHero/PageHero';
import { CONTACT, mailtoWithSubject } from '../../content/contact';
import styles from './ContactPage.module.css';

const TOPICS = ['risk', 'project', 'earthing', 'spd', 'inspection', 'products'] as const;

export function ContactPage() {
  const { t } = useTranslation();
  const rootRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      gsap.matchMedia().add(MEDIA.motion, revealOnScroll);
    },
    { scope: rootRef },
  );

  return (
    <div ref={rootRef}>
      <PageHero
        eyebrow={t('pages.contact.eyebrow')}
        title={t('pages.contact.title')}
        lead={t('pages.contact.lead')}
      />

      <section className={styles.section} aria-label={t('contact.channelsLabel')}>
        <div className={styles.channels}>
          <article className={`${styles.card} ${styles.featured}`} data-reveal>
            <h2 className={styles.cardTitle}>{t('contact.email.title')}</h2>
            <p className={styles.value}>{CONTACT.email.display}</p>
            <a className={styles.action} href={CONTACT.email.href}>
              {t('contact.email.action')}
              <span aria-hidden="true">↗</span>
            </a>
          </article>

          <article className={styles.card} data-reveal>
            <h2 className={styles.cardTitle}>{t('contact.phone.title')}</h2>
            <p className={styles.value}>{CONTACT.phone.display}</p>
            <a className={styles.action} href={CONTACT.phone.href}>
              {t('contact.phone.action')}
              <span aria-hidden="true">↗</span>
            </a>
          </article>

          <article className={styles.card} data-reveal>
            <h2 className={styles.cardTitle}>{t('contact.address.title')}</h2>
            <address className={styles.address}>
              {CONTACT.address.lines.map((line) => (
                <span key={line}>{line}</span>
              ))}
            </address>
          </article>
        </div>
      </section>

      <section className={styles.topics} aria-labelledby="contact-topics">
        <div data-reveal>
          <h2 id="contact-topics" className={styles.topicsTitle}>
            {t('contact.topics.title')}
          </h2>
          <p className={styles.topicsText}>{t('contact.topics.text')}</p>
        </div>
        <ul className={styles.topicList}>
          {TOPICS.map((topic) => (
            <li key={topic} data-reveal>
              <a className={styles.topic} href={mailtoWithSubject(t(`contact.topics.items.${topic}`))}>
                {t(`contact.topics.items.${topic}`)}
                <span aria-hidden="true">→</span>
              </a>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
