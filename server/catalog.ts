import { apiError, methodNotAllowed } from './http.js';
import { createStorage, readStorageConfig, StorageConfigError, type Storage } from './storage.js';

/**
 * Katalog dosyaları (PDF ve sayfa görselleri) repoda değil, R2'de `catalog/` altında durur. Her deploy'un yüzlerce
 * MB'lık kopyasını saklamamak için böyle yapıldı. Sitedeki adresler değişmedi: `vercel.json`, `/catalog/*` isteklerini
 * `api/catalog.ts` işlevine yönlendirir. İşlev dosyayı aktarmaz, tarayıcıyı süreli imzalı R2 adresine yönlendirir.
 * Böylece dosya Vercel üzerinden geçmez.
 *
 * - Önek (`R2_PREFIX`) uygulanmaz: katalog yerelde ve yayında aynıdır.
 * - İmza günün başlangıcına göre atılır: gün içinde her istek aynı adresi alır ve tarayıcı önbelleği çalışır.
 *   İmza 7 gün geçerlidir; yönlendirmenin önbellek süresi bundan çok kısadır.
 * - PDF'ler `?name=<dosya>.pdf` ile istenirse o adla indirilir (`download` niteliği başka alan adına geçen
 *   yönlendirmede yok sayılır).
 * - Dosyalar `scripts/upload-catalog.mjs` ile yüklenir.
 */
const CATALOG_PATH = /^\/catalog\/((?:[a-z0-9-]+\/)*[a-z0-9-]+\.(?:webp|pdf))$/;
const DOWNLOAD_NAME = /^[a-z0-9-]{1,120}\.pdf$/;
const SIGNATURE_SECONDS = 7 * 24 * 60 * 60;
const REDIRECT_CACHE = 'public, max-age=3600, s-maxage=3600';

function getCatalogStorage(): Storage | null {
  try {
    return createStorage({ ...readStorageConfig(), prefix: '' });
  } catch (cause) {
    if (cause instanceof StorageConfigError) return null;
    throw cause;
  }
}

/** `aws4fetch` biçiminde (YYYYMMDDTHHMMSSZ) bugünün UTC başlangıcı. */
function startOfDay(now: Date): string {
  return `${now.toISOString().slice(0, 10).replaceAll('-', '')}T000000Z`;
}

export function isCatalogPath(pathname: string): boolean {
  return CATALOG_PATH.test(pathname);
}

export async function handleCatalog(request: Request, pathname: string): Promise<Response> {
  const method = request.method.toUpperCase();
  if (method !== 'GET' && method !== 'HEAD') return methodNotAllowed(['GET', 'HEAD']);

  const path = CATALOG_PATH.exec(pathname)?.[1];
  if (!path) return apiError('not_found', 404);
  const storage = getCatalogStorage();
  if (!storage) return apiError('storage_not_configured', 500);

  const key = `catalog/${path}`;
  // Eksik dosya R2'nin XML hatası yerine sitenin 404'ünü alsın; yönlendirme önbelleklendiği için bu nadir çalışır.
  if (!(await storage.head(key))) return apiError('not_found', 404, { 'Cache-Control': REDIRECT_CACHE });

  const query: Record<string, string> = {};
  const name = new URL(request.url).searchParams.get('name');
  if (path.endsWith('.pdf') && name && DOWNLOAD_NAME.test(name)) {
    query['response-content-disposition'] = `attachment; filename="${name}"`;
  }
  const location = await storage.presignGet(key, query, SIGNATURE_SECONDS, startOfDay(new Date()));
  return new Response(null, { status: 302, headers: { Location: location, 'Cache-Control': REDIRECT_CACHE } });
}
