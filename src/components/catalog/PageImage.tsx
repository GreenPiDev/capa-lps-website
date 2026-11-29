import { useTranslation } from 'react-i18next';
import type { Catalog } from '../../content/catalog';

export function PageImage({ catalog, page, sizes }: { catalog: Catalog; page: number; sizes: string }) {
  const { t } = useTranslation();

  return (
    <img
      {...catalog.pageImage(page)}
      sizes={sizes}
      alt={t('catalog.pageAlt', { page })}
      decoding="sync"
      draggable={false}
    />
  );
}
