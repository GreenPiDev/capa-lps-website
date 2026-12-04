// Katalog dosyalarını (PDF ve sayfa görselleri) R2'de `catalog/` altına yükler. Site bu dosyaları `server/catalog.ts`
// üzerinden sunar. Dosyalar repoda tutulmaz; kaynak klasör varsayılan olarak `CAPA/web-catalog/` (gitignore'da).
//
//   node --env-file=.env.local scripts/upload-catalog.mjs [klasör]
//
// R2'de aynı boyutta duran dosya atlanır. `R2_PREFIX` uygulanmaz: katalog yerelde ve yayında aynıdır.
import { readdir, readFile, stat } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { AwsClient } from 'aws4fetch';

const SOURCE = process.argv[2] ?? 'CAPA/web-catalog';
const CONTENT_TYPES = { '.pdf': 'application/pdf', '.webp': 'image/webp' };
// Adres imzası günde bir yenilendiği için önbellek en fazla bir gün eski kalır.
const CACHE_CONTROL = 'public, max-age=86400';
const PARALLEL = 8;

const { R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET } = process.env;
if (!R2_ACCOUNT_ID || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY || !R2_BUCKET) {
  console.error('R2 ortam değişkenleri eksik. `node --env-file=.env.local` ile çalıştırın.');
  process.exit(1);
}

const client = new AwsClient({
  accessKeyId: R2_ACCESS_KEY_ID,
  secretAccessKey: R2_SECRET_ACCESS_KEY,
  service: 's3',
  region: 'auto',
});
const endpoint = `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com/${R2_BUCKET}`;
const objectUrl = (key) => `${endpoint}/${key.split('/').map(encodeURIComponent).join('/')}`;

async function* walk(folder) {
  for (const entry of await readdir(folder, { withFileTypes: true })) {
    const path = join(folder, entry.name);
    if (entry.isDirectory()) yield* walk(path);
    else yield path;
  }
}

const files = [];
for await (const path of walk(SOURCE)) {
  const extension = path.slice(path.lastIndexOf('.'));
  if (CONTENT_TYPES[extension]) files.push({ path, extension });
}

let uploaded = 0;
let skipped = 0;
const failed = [];

async function upload({ path, extension }) {
  const key = `catalog/${relative(SOURCE, path).split(sep).join('/')}`;
  const { size } = await stat(path);
  const head = await client.fetch(objectUrl(key), { method: 'HEAD' });
  if (head.ok && Number(head.headers.get('content-length')) === size) {
    skipped++;
    return;
  }
  const response = await client.fetch(objectUrl(key), {
    method: 'PUT',
    headers: { 'Content-Type': CONTENT_TYPES[extension], 'Cache-Control': CACHE_CONTROL },
    body: await readFile(path),
  });
  if (response.ok) uploaded++;
  else failed.push(`${key}: ${response.status} ${(await response.text()).slice(0, 200)}`);
}

const queue = [...files];
await Promise.all(
  Array.from({ length: PARALLEL }, async () => {
    while (queue.length > 0) await upload(queue.shift());
  }),
);

console.log(`${files.length} dosya: ${uploaded} yüklendi, ${skipped} zaten vardı, ${failed.length} hata.`);
for (const line of failed) console.error(`  ${line}`);
if (failed.length > 0) process.exit(1);
