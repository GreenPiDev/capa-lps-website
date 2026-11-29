import { type FormEvent, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router';
import {
  type Answers,
  type AssessmentError,
  type AssessmentRequest,
  type AssessmentResponse,
  CONTACT_FIELDS,
  type ContactDetails,
  type ContactField,
  FIELD_LIMITS,
  invalidContactFields,
  PROVINCES,
  type QuestionId,
} from '../../../shared/risk';
import button from '../../components/ui/Button.module.css';
import { CONTACT } from '../../content/contact';
import { ROUTES } from '../../content/navigation';
import { SITE } from '../../content/site';
import { getLocaleFromPathname } from '../../i18n/locale';
import type { Outcome } from './AssessmentPage';
import styles from './AssessmentPage.module.css';
import { OptionGroup } from './OptionGroup';
import { useRevealPanel } from './useRevealPanel';

const STEPS = [
  { id: 'facility', questions: ['buildingType'] },
  { id: 'exposure', questions: ['height', 'environment'] },
  { id: 'impact', questions: ['occupancy', 'criticality'] },
  { id: 'protection', questions: ['lps', 'spd', 'earthing'] },
  { id: 'contact', questions: [] },
] as const satisfies readonly { id: string; questions: readonly QuestionId[] }[];

const INPUT_PROPS: Record<ContactField, { type: string; autoComplete: string }> = {
  name: { type: 'text', autoComplete: 'name' },
  company: { type: 'text', autoComplete: 'organization' },
  email: { type: 'email', autoComplete: 'email' },
  phone: { type: 'tel', autoComplete: 'tel' },
};

async function submitAssessment(request: AssessmentRequest): Promise<AssessmentResponse> {
  try {
    const response = await fetch('/api/risk-assessment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
      signal: AbortSignal.timeout(25_000),
    });
    return (await response.json()) as AssessmentResponse;
  } catch {
    return { ok: false, error: 'failed' };
  }
}

export function RiskForm({ onComplete }: { onComplete: (outcome: Outcome) => void }) {
  const { t } = useTranslation('risk');
  const locale = getLocaleFromPathname(useLocation().pathname);
  const [stepIndex, setStepIndex] = useState(0);
  const [answers, setAnswers] = useState<Partial<Answers>>({});
  const [contact, setContact] = useState<ContactDetails>({ name: '', company: '', email: '', phone: '' });
  const [consent, setConsent] = useState(false);
  const [website, setWebsite] = useState('');
  const [showErrors, setShowErrors] = useState(false);
  const [serverError, setServerError] = useState<AssessmentError | null>(null);
  const [isSending, setIsSending] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const shownStepRef = useRef(0);
  const revealPanel = useRevealPanel(formRef);

  const step = STEPS[stepIndex];
  const isLast = stepIndex === STEPS.length - 1;
  const invalidFields = invalidContactFields(contact);

  const isStepComplete = (index: number) => {
    const { id, questions } = STEPS[index];
    if (id === 'facility' && !answers.province) return false;
    return questions.every((question) => answers[question]);
  };

  // Adım değişince odak yeni adıma taşınır, görünüm de formun başına döner.
  useEffect(() => {
    if (shownStepRef.current === stepIndex) return;
    shownStepRef.current = stepIndex;
    headingRef.current?.focus({ preventScroll: true });
    revealPanel();
  }, [stepIndex, revealPanel]);

  const goTo = (index: number) => {
    setShowErrors(false);
    setServerError(null);
    setStepIndex(index);
  };

  const setAnswer = (key: keyof Answers, value: string) => {
    setAnswers((current) => ({ ...current, [key]: value }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSending) return;

    if (!isLast) {
      if (isStepComplete(stepIndex)) goTo(stepIndex + 1);
      else setShowErrors(true);
      return;
    }

    setShowErrors(true);
    setServerError(null);
    if (invalidFields.length > 0 || !consent) {
      const first = invalidFields[0] ?? 'consent';
      formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }

    setIsSending(true);
    // Son adıma yalnızca tüm sorular yanıtlanınca gelinebildiği için yanıtlar tamdır.
    const response = await submitAssessment({ locale, answers: answers as Answers, contact, consent, website });
    setIsSending(false);

    if (response.ok) {
      onComplete({ result: response.result, email: contact.email.trim(), emailSent: response.emailSent });
    } else {
      setServerError(response.error);
    }
  };

  return (
    <form ref={formRef} className={styles.form} onSubmit={handleSubmit} noValidate>
      <ol className={styles.steps} aria-label={t('stepsLabel')}>
        {STEPS.map(({ id }, index) => (
          <li key={id}>
            <button
              type="button"
              className={styles.step}
              data-done={index < stepIndex}
              aria-current={index === stepIndex ? 'step' : undefined}
              disabled={index > stepIndex || isSending}
              onClick={() => goTo(index)}
            >
              <span className={styles.stepNumber} aria-hidden="true">
                {index < stepIndex ? '✓' : index + 1}
              </span>
              <span className={styles.stepLabel}>{t(`steps.${id}`)}</span>
            </button>
          </li>
        ))}
      </ol>

      <div key={step.id} className={styles.body}>
        <div className={styles.titleGroup}>
          <p className={styles.count}>{t('stepCount', { current: stepIndex + 1, total: STEPS.length })}</p>
          <h2 ref={headingRef} className={styles.heading} tabIndex={-1}>
            {t(isLast ? 'contact.title' : `steps.${step.id}`)}
          </h2>
        </div>

        {step.questions.map((question) => (
          <OptionGroup
            key={question}
            question={question}
            value={answers[question]}
            onChange={(value) => setAnswer(question, value)}
          />
        ))}

        {step.id === 'facility' && (
          <div className={styles.field}>
            <label className={styles.label} htmlFor="province">
              {t('province.label')}
            </label>
            <select
              id="province"
              name="province"
              className={styles.input}
              value={answers.province ?? ''}
              onChange={(event) => setAnswer('province', event.target.value)}
            >
              <option value="" disabled>
                {t('province.placeholder')}
              </option>
              {PROVINCES.map((province) => (
                <option key={province}>{province}</option>
              ))}
            </select>
          </div>
        )}

        {isLast && (
          <>
            <p className={styles.intro}>{t('contact.text', { brand: SITE.brand })}</p>
            <div className={styles.fields}>
              {CONTACT_FIELDS.map((field) => {
                const hasError = showErrors && invalidFields.includes(field);
                return (
                  <div key={field} className={styles.field}>
                    <label className={styles.label} htmlFor={`contact-${field}`}>
                      {t(`contact.fields.${field}`)}{' '}
                      {field === 'phone' && <span className={styles.optional}>{t('contact.optional')}</span>}
                    </label>
                    <input
                      {...INPUT_PROPS[field]}
                      id={`contact-${field}`}
                      name={field}
                      className={styles.input}
                      value={contact[field]}
                      maxLength={FIELD_LIMITS[field]}
                      required={field !== 'phone'}
                      aria-invalid={hasError}
                      aria-describedby={hasError ? `error-${field}` : undefined}
                      onChange={(event) => setContact((current) => ({ ...current, [field]: event.target.value }))}
                    />
                    {hasError && (
                      <p id={`error-${field}`} className={styles.error}>
                        {t(`errors.${field}`)}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Bot tuzağı: görsel olarak ve ekran okuyucudan gizlidir. */}
            <div className="visually-hidden" aria-hidden="true">
              <label>
                {t('contact.honeypot')}
                <input
                  name="website"
                  tabIndex={-1}
                  autoComplete="off"
                  value={website}
                  onChange={(event) => setWebsite(event.target.value)}
                />
              </label>
            </div>

            <div className={styles.consent}>
              <label>
                <input
                  type="checkbox"
                  name="consent"
                  checked={consent}
                  required
                  aria-invalid={showErrors && !consent}
                  aria-describedby={showErrors && !consent ? 'error-consent' : undefined}
                  onChange={(event) => setConsent(event.target.checked)}
                />
                <span>{t('contact.consent')}</span>
              </label>
              {/* Yeni sekmede açılır, doldurulan form kaybolmaz. */}
              <a className={styles.privacy} href={ROUTES.privacy[locale]} target="_blank" rel="noopener">
                {t('contact.privacyLink')}
              </a>
              {showErrors && !consent && (
                <p id="error-consent" className={styles.error}>
                  {t('errors.consent')}
                </p>
              )}
            </div>
          </>
        )}
      </div>

      <div role="alert">
        {!isLast && showErrors && !isStepComplete(stepIndex) && <p className={styles.alert}>{t('errors.step')}</p>}
        {serverError && (
          <p className={styles.alert}>{t(`errors.${serverError}`, { email: CONTACT.email.display })}</p>
        )}
      </div>

      <div className={styles.actions}>
        {stepIndex > 0 && (
          <button type="button" className={button.ghost} disabled={isSending} onClick={() => goTo(stepIndex - 1)}>
            {t('actions.back')}
          </button>
        )}
        <button type="submit" className={`${button.primary} ${styles.submit}`} disabled={isSending}>
          {t(isSending ? 'actions.sending' : isLast ? 'actions.submit' : 'actions.next')}
        </button>
      </div>
    </form>
  );
}
