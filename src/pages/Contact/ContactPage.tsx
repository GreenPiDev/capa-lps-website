import { useTranslation } from 'react-i18next';
import { PageHero } from '../../components/layout/PageHero/PageHero';
import { CONTACT, mailtoWithSubject } from '../../content/contact';
import styles from './ContactPage.module.css';

const TOPICS = ['risk', 'project', 'earthing', 'spd', 'inspection', 'products'] as const;

export function ContactPage() {
  const { t } = useTranslation();

  return (
    <PageHero title={t('pages.contact.title')} lead={t('pages.contact.lead')} wide>
      <div className={styles.layout}>
        <section className={styles.channels} aria-label={t('contact.channelsLabel')}>
          <article className={`${styles.card} ${styles.featured}`} data-fade>
            <h2 className={styles.cardTitle}>{t('contact.email.title')}</h2>
            <p className={styles.value}>{CONTACT.email.display}</p>
            <a className={styles.action} href={CONTACT.email.href}>
              {t('contact.email.action')}
              <span aria-hidden="true">↗</span>
            </a>
          </article>

          <article className={styles.card} data-fade>
            <h2 className={styles.cardTitle}>{t('contact.phone.title')}</h2>
            <p className={styles.value}>{CONTACT.phone.display}</p>
            <a className={styles.action} href={CONTACT.phone.href}>
              {t('contact.phone.action')}
              <span aria-hidden="true">↗</span>
            </a>
          </article>

          <article className={styles.card} data-fade>
            <h2 className={styles.cardTitle}>{t('contact.address.title')}</h2>
            <address className={styles.address}>
              {CONTACT.address.lines.map((line) => (
                <span key={line}>{line}</span>
              ))}
            </address>
          </article>
        </section>

        <section className={styles.topics} aria-labelledby="contact-topics">
          <div data-fade>
            <h2 id="contact-topics" className={styles.topicsTitle}>
              {t('contact.topics.title')}
            </h2>
            <p className={styles.topicsText}>{t('contact.topics.text')}</p>
          </div>
          <ul className={styles.topicList}>
            {TOPICS.map((topic) => (
              <li key={topic} data-fade>
                <a className={styles.topic} href={mailtoWithSubject(t(`contact.topics.items.${topic}`))}>
                  {t(`contact.topics.items.${topic}`)}
                  <span aria-hidden="true">→</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </PageHero>
  );
}
