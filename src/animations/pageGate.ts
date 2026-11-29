// Yükleme ekranı veya perde sayfayı örterken giriş animasyonları bekler, örtü kalkınca başlar.
// Site yükleme ekranıyla açıldığı için başlangıçta örtülüdür.
let covered = true;
const waiting = new Set<() => void>();

export function coverPage(): void {
  covered = true;
}

export function revealPage(): void {
  covered = false;
  const queued = [...waiting];
  waiting.clear();
  queued.forEach((callback) => callback());
}

export function isPageCovered(): boolean {
  return covered;
}

/** Sayfa görünürse hemen, değilse görünür olunca çağırır. Dönen fonksiyon bekleyen çağrıyı iptal eder. */
export function onPageReveal(callback: () => void): () => void {
  if (!covered) {
    callback();
    return () => undefined;
  }
  waiting.add(callback);
  return () => waiting.delete(callback);
}
