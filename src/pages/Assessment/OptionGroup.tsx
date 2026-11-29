import { useTranslation } from 'react-i18next';
import { optionsOf, type QuestionId } from '../../../shared/risk';
import styles from './AssessmentPage.module.css';

interface OptionGroupProps {
  question: QuestionId;
  value: string | undefined;
  onChange: (value: string) => void;
}

/** Bir sorunun kart görünümlü seçenekleri; klavye davranışı yerel radyo düğmelerinden gelir. */
export function OptionGroup({ question, value, onChange }: OptionGroupProps) {
  const { t } = useTranslation('risk');

  return (
    <fieldset className={styles.group}>
      <legend className={styles.label}>{t(`questions.${question}.label`)}</legend>
      <div className={styles.options}>
        {optionsOf(question).map((option) => {
          // Seçenek anahtarları `shared/risk.ts` ile çeviri dosyasında aynıdır.
          const key = `questions.${question}.options.${option}` as 'questions.height.options.under10';
          return (
            <label key={option} className={styles.option}>
              <input
                type="radio"
                name={question}
                value={option}
                checked={value === option}
                onChange={() => onChange(option)}
              />
              <span>
                <span className={styles.optionLabel}>{t(`${key}.label`)}</span>
                <span className={styles.optionText}>{t(`${key}.description`)}</span>
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
