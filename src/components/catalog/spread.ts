// Kitap düzeni: geniş ekranda kapak tek, sonraki sayfalar çift hâlinde (2-3, 4-5, …) görünür.

export interface Faces {
  left: number | null;
  right: number | null;
}

/** Verilen sayfayı içeren görünümün ilk sayfası. */
export function viewStart(page: number, isSpread: boolean, pageCount: number): number {
  const clamped = Math.min(pageCount, Math.max(1, page));
  if (!isSpread || clamped === 1) return clamped;
  return clamped - (clamped % 2);
}

export function nextStart(start: number, isSpread: boolean, pageCount: number): number | null {
  const next = isSpread && start > 1 ? start + 2 : start + 1;
  return next <= pageCount ? next : null;
}

export function previousStart(start: number, isSpread: boolean): number | null {
  if (start <= 1) return null;
  return isSpread ? Math.max(1, start - 2) : start - 1;
}

export function facesOf(start: number, isSpread: boolean, pageCount: number): Faces {
  if (!isSpread) return { left: null, right: start };
  if (start === 1) return { left: null, right: 1 };
  return { left: start, right: start < pageCount ? start + 1 : null };
}
