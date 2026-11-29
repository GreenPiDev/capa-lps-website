import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PageHero } from '../../components/layout/PageHero/PageHero';
import type { AssessmentResult } from '../../../shared/risk';
import { Article } from './Article';
import styles from './AssessmentPage.module.css';
import { ResultView } from './ResultView';
import { RiskForm } from './RiskForm';

export interface Outcome {
  result: AssessmentResult;
  email: string;
  emailSent: boolean;
}

export function AssessmentPage() {
  const { t } = useTranslation('risk');
  const [outcome, setOutcome] = useState<Outcome | null>(null);

  return (
    <>
      <PageHero
        eyebrow={t('eyebrow')}
        title={t('title')}
        lead={t('lead')}
        note={t('disclaimer')}
      >
        <section className={styles.panel} aria-label={t('formLabel')}>
          {outcome ? (
            <ResultView outcome={outcome} onRestart={() => setOutcome(null)} />
          ) : (
            <RiskForm onComplete={setOutcome} />
          )}
        </section>
      </PageHero>
      <Article />
    </>
  );
}
