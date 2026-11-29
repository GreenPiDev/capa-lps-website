import { useTranslation } from 'react-i18next';
import { catalogPageImage } from '../../content/catalog';
import type { Locale } from '../../i18n/locale';

export function PageImage({ locale, page, sizes }: { locale: Locale; page: number; sizes: string }) {
  const { t } = useTranslation();

  return (
    <img
      {...catalogPageImage(locale, page)}
      sizes={sizes}
      alt={t('catalog.pageAlt', { page })}
      decoding="sync"
      draggable={false}
    />
  );
}
