import { type KeyboardEvent, type ReactNode, useRef } from 'react';
import { type Locale, LOCALES } from '../../i18n/locale';
import styles from './LocaleTabs.module.css';

interface LocaleTabsProps {
  /** Sekme grubunun erişilebilir adı. */
  label: string;
  idPrefix: string;
  active: Locale;
  onChange: (locale: Locale) => void;
  tabLabel: (locale: Locale) => string;
  renderPanel: (locale: Locale) => ReactNode;
}

/**
 * İki dilde girilen içerik için sekmeler (WAI-ARIA tabs deseni: oklar, Home/End). Panellerin hepsi bağlı kalır,
 * yalnızca görünürlükleri değişir: yazılanlar sekme değişince kaybolmaz.
 */
export function LocaleTabs({ label, idPrefix, active, onChange, tabLabel, renderPanel }: LocaleTabsProps) {
  const tabRefs = useRef(new Map<Locale, HTMLButtonElement>());

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const moves: Record<string, number> = {
      ArrowRight: index + 1,
      ArrowLeft: index - 1,
      Home: 0,
      End: LOCALES.length - 1,
    };
    if (!(event.key in moves)) return;
    event.preventDefault();
    const locale = LOCALES[(moves[event.key] + LOCALES.length) % LOCALES.length];
    onChange(locale);
    tabRefs.current.get(locale)?.focus();
  };

  return (
    <div>
      <div className={styles.tabList} role="tablist" aria-label={label}>
        {LOCALES.map((locale, index) => (
          <button
            key={locale}
            ref={(element) => {
              if (element) tabRefs.current.set(locale, element);
              else tabRefs.current.delete(locale);
            }}
            id={`${idPrefix}-tab-${locale}`}
            className={styles.tab}
            type="button"
            role="tab"
            aria-selected={locale === active}
            aria-controls={`${idPrefix}-panel-${locale}`}
            tabIndex={locale === active ? 0 : -1}
            onClick={() => onChange(locale)}
            onKeyDown={(event) => handleKeyDown(event, index)}
          >
            {tabLabel(locale)}
          </button>
        ))}
      </div>

      {LOCALES.map((locale) => (
        <div
          key={locale}
          id={`${idPrefix}-panel-${locale}`}
          className={styles.panel}
          role="tabpanel"
          aria-labelledby={`${idPrefix}-tab-${locale}`}
          hidden={locale !== active}
        >
          {renderPanel(locale)}
        </div>
      ))}
    </div>
  );
}
