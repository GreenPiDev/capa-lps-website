// Kitap düzeni: geniş ekranda kapak tek, sonraki sayfalar çift hâlinde (2-3, 4-5, …) görünür.
import { CATALOG_PAGE_COUNT } from '../../content/catalog';

export interface Faces {
  left: number | null;
  right: number | null;
}

/** Verilen sayfayı içeren görünümün ilk sayfası. */
export function viewStart(page: number, isSpread: boolean): number {
  const clamped = Math.min(CATALOG_PAGE_COUNT, Math.max(1, page));
  if (!isSpread || clamped === 1) return clamped;
  return clamped - (clamped % 2);
}

export function nextStart(start: number, isSpread: boolean): number | null {
  const next = isSpread && start > 1 ? start + 2 : start + 1;
  return next <= CATALOG_PAGE_COUNT ? next : null;
}

export function previousStart(start: number, isSpread: boolean): number | null {
  if (start <= 1) return null;
  return isSpread ? Math.max(1, start - 2) : start - 1;
}

export function facesOf(start: number, isSpread: boolean): Faces {
  if (!isSpread) return { left: null, right: start };
  if (start === 1) return { left: null, right: 1 };
  return { left: start, right: start < CATALOG_PAGE_COUNT ? start + 1 : null };
}
