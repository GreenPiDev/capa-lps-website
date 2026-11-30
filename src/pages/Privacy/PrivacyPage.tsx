import { useTranslation } from 'react-i18next';
import { PageHero } from '../../components/layout/PageHero/PageHero';
import { CONTACT } from '../../content/contact';
import { SITE } from '../../content/site';
import styles from './PrivacyPage.module.css';

// DİKKAT: Metin taslaktır, firma (ve hukuk danışmanı) onayı bekler.
const SECTIONS = ['controller', 'data', 'purpose', 'transfer', 'retention', 'rights'] as const;

export function PrivacyPage() {
  const { t } = useTranslation('risk');
  const values = { brand: SITE.brand, email: CONTACT.email.display };

  return (
    <div className={styles.page}>
      <PageHero title={t('privacy.title')} lead={t('privacy.lead')} compact />
      <div className={styles.content}>
        {SECTIONS.map((section) => (
          <section key={section}>
            <h2>{t(`privacy.sections.${section}.title`)}</h2>
            <p>{t(`privacy.sections.${section}.text`, values)}</p>
          </section>
        ))}
      </div>
    </div>
  );
}
