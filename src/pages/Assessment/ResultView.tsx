import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';
import { AREA_IDS, type Level, LEVELS } from '../../../shared/risk';
import button from '../../components/ui/Button.module.css';
import { ROUTES } from '../../content/navigation';
import { getLocaleFromPathname } from '../../i18n/locale';
import type { Outcome } from './AssessmentPage';
import styles from './AssessmentPage.module.css';
import { useRevealPanel } from './useRevealPanel';

/** Düzey, renge bağlı kalmadan dolu çubuk sayısıyla da anlatılır. */
function Meter({ level }: { level: Level }) {
  return (
    <span className={styles.meter} aria-hidden="true">
      {LEVELS.map((step, index) => (
        <span key={step} data-filled={index <= LEVELS.indexOf(level)} />
      ))}
    </span>
  );
}

export function ResultView({ outcome, onRestart }: { outcome: Outcome; onRestart: () => void }) {
  const { t } = useTranslation('risk');
  const locale = getLocaleFromPathname(useLocation().pathname);
  const rootRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const { result, email, emailSent } = outcome;
  const revealPanel = useRevealPanel(rootRef);

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
    revealPanel();
  }, [revealPanel]);

  return (
    <div ref={rootRef} className={styles.result}>
      <div className={styles.overall}>
        <h2 ref={headingRef} className={styles.heading} tabIndex={-1}>
          {t('result.overallTitle')}: <span className={styles.level}>{t(`levels.${result.overall}`)}</span>
        </h2>
        <Meter level={result.overall} />
        <p className={styles.intro}>{t(`result.summaries.${result.overall}`)}</p>
      </div>

      <p className={styles.alert} role="status">
        {t(emailSent ? 'result.emailSent' : 'result.emailFailed', { email })}
      </p>

      <h3 className={styles.subheading}>{t('result.areasTitle')}</h3>
      <ul className={styles.areas}>
        {AREA_IDS.map((area) => (
          <li key={area}>
            <span className={styles.optionText}>{t(`areas.${area}`)}</span>
            <strong>{t(`levels.${result.areas[area]}`)}</strong>
            <Meter level={result.areas[area]} />
          </li>
        ))}
      </ul>

      <h3 className={styles.subheading}>{t('result.factorsTitle')}</h3>
      {result.factors.length > 0 ? (
        <ul className={styles.factors}>
          {result.factors.map(({ question, option }) => {
            // Yalnızca puanı sıfırdan büyük yanıtlar gelir; her birinin açıklaması çeviri dosyasındadır.
            const key = `factors.${question}.${option}` as 'factors.height.over30';
            return (
              <li key={question}>
                <strong>{t(`questions.${question}.label`)}</strong>
                <p>{t(key)}</p>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className={styles.intro}>{t('result.noFactors')}</p>
      )}

      <div className={styles.actions}>
        <button type="button" className={button.ghost} onClick={onRestart}>
          {t('actions.restart')}
        </button>
        <Link className={`${button.primary} ${styles.submit}`} to={ROUTES.contact[locale]}>
          {t('actions.contact')}
        </Link>
      </div>
    </div>
  );
}
