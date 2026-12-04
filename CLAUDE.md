# Çapa LPS Web Sitesi

Çapa LPS (Lightning Protection Systems, yıldırımdan korunma sistemleri) firmasının web sitesi. Çok sayfalı site aşamalı olarak kuruluyor; içerikler yerel `CAPA/` klasöründedir (gitignore'da).

## Çalışma Şekli

- Görsel veya içeriksel geliştirme yalnızca kullanıcı istediğinde yapılır. Kapsam dışına çıkılmaz.
- Kullanıcıya sormadan tarayıcı testi yapılmaz, sunucu (`npm run dev`, `npm run preview`) ayağa kaldırılmaz.
- Kullanıcı açıkça söylemeden hiçbir şey commit'lenmez ve pushlanmaz. `main` dalına her push Vercel'de otomatik production deploy tetikler.
- Commit mesajlarına `Co-Authored-By` satırı veya Claude'a ait herhangi bir imza eklenmez.
- İş bitmeden `npm run typecheck`, `npm run lint` ve `npm run build` çalıştırılır. `build`, çeviri anahtarı kontrolünü de içerir.
- API kullanmadan önce context7 ile güncel dokümana bakılır.
- Yeni bağımlılık eklemeden önce gerekçesi söylenir.

## Teknoloji

React 19, Vite, TypeScript (`strict`), i18next + react-i18next, GSAP + `@gsap/react` (`src/animations/gsap.ts` üzerinden), Lenis, React Router, three + `@react-three/fiber` (yalnızca hero sahnesi), Geist Variable font, CSS Modules + CSS değişkenleri (`src/styles/tokens.css`).

## Hero 3D Sahnesi

- `src/sections/Hero/HeroScene.tsx`: akış (model belirir → yıldırım → diğer model), oynat düğmesi ve model göstergeleri; zamanlamalar dosyanın başında. WebGL yoksa veya sahne hata verirse `IMAGES.hero` gösterilir.
- `src/scene/`: `HeroCanvas` (ayrı parça olarak `lazy` yüklenir, model kadrajları burada), `HeroStage` (gece ışıkları, kamera, son işleme), `LightningStrike`, `model/` (kodla üretilen sanayi binası ve villa; dokular canvas ile). `scene/` içindeki hiçbir şey ana pakete doğrudan import edilmez.
- Çizim yalnızca gerektiğinde yapılır (`frameloop="demand"`); sahne ekran dışındayken veya sekme gizliyken durur. Animasyon ekleyen kod `invalidate()` çağırır.
- `scene/` arayüz renklerini `readToken` ile token'lardan alır; model dokularının ve malzemelerinin renkleri görsel içeriğidir, palet kuralının dışındadır. İletkenler turuncudur (kullanıcı isteği).

## Risk Ön Değerlendirmesi

- Sayfa `/yildirim-risk-on-degerlendirmesi` (`/en/lightning-risk-pre-assessment`), aydınlatma metni `/aydinlatma-metni` (`/en/privacy-notice`). IEC 62305-2 hesabı değildir; öyle sunulmaz.
- Soru, doğrulama ve puanlama kuralları `shared/risk.ts` içindedir; arayüz ve `api/` birlikte kullanır. Metinler `risk.json` dosyalarındadır.
- `api/risk-assessment.ts` (Vercel Function) e-postaları Resend ile gönderir, form verisi saklamaz (yalnızca anonim sayaç artırır). Ortam değişkenleri `.env.example` içindedir.
- `api/` ve `shared/` içindeki göreli importlar `.js` uzantılı yazılır (Node ESM). `npm run dev` bu API'yi çalıştırmaz (yalnızca blog, panel, katalog ve istatistik API'si çalışır).
- E-posta şablonu CSS değişkeni kullanamadığı için palet HEX değerleri `api/_lib/emails.ts` içinde tekrarlanır.

## Blog ve Yönetim Paneli

- Yazılar koda gömülmez, `/admin-panel` üzerinden eklenir (sitede bağlantısı yok, `noindex`). Yapı `09-ergu-website` projesindekiyle aynıdır: Vercel Functions (`api/admin.ts`, `api/blog.ts`), mantık `server/` altında, ortak sınır ve tipler `shared/blog.ts`.
- Veritabanı yok: Cloudflare R2 içinde `blog/index.json` ve `blog/images/`. Yerel ve yayın aynı bucket'ı kullanır; yerelde `R2_PREFIX=dev` ile dosyalar `dev/blog/` altına gider, yayında boştur. Bucket'ın public URL'i (r2.dev) kullanılmaz; görseller `/api/blog/images/*` üzerinden aktarılır. Yükleme imzalı adresle tarayıcıdan doğrudan R2'ye yapılır (bucket CORS gerekir).
- Giriş bilgisi ortam değişkenlerindedir (`ADMIN_*`, `R2_*`; `.env.example`), şifre yalnızca scrypt özeti olarak tutulur (`scripts/admin-password-hash.mjs`). Şifre koda veya belgeye yazılmaz.
- Panel dashboard düzenindedir (solda menü, `AdminShell`); genişletilecektir. Yeni bölüm `src/content/adminNavigation.ts` üzerinden eklenir. İki dilli alanlar `LocaleTabs` sekmeleriyle girilir.
- Yazı adresi `/blog/<slug>` (`/en/blog/<slug>`); slug Türkçe başlıktan bir kez üretilir. İngilizce boşsa Türkçe metin görünür.

## Katalog Dosyaları

- PDF'ler ve sayfa görselleri repoda değil, R2'de `catalog/` altındadır (önek uygulanmaz). Her deploy'un ~170 MB'lık kopyasını Vercel'de saklamamak için böyle yapıldı; dosyalar `public/` altına geri konmaz.
- Sitedeki adresler aynıdır (`/catalog/...`). `vercel.json` bunları `api/catalog.ts` işlevine yönlendirir; `server/catalog.ts` tarayıcıyı süreli imzalı R2 adresine yönlendirir (302). İmza gün başına sabittir, böylece önbellek çalışır. PDF indirme adı `?name=` ile verilir.
- Kaynak dosyalar yerelde `CAPA/web-catalog/` içindedir. Yeni veya değişen dosya şöyle yüklenir: `node --env-file=.env.local scripts/upload-catalog.mjs`. Değişen dosyanın adresi aynı kalırsa tarayıcıda en fazla bir gün eski görünebilir.

## Site İstatistikleri

- Panelde `/admin-panel/statistics`. Yalnızca toplam sayılar tutulur; kişisel veri, IP veya çerez eklenmez.
- Sayaçlar Upstash Redis'tedir (REST API, paket yok): gün başına bir hash. Yerelde `STATS_PREFIX=dev`. Ayar yoksa site sayaçsız çalışır.
- Olay tipleri `shared/stats.ts`, sunucu `server/stats/`, tarayıcı `src/analytics/`. Yeni sayfa `STATS_PAGES` listesine eklenir (eklenmezse tip hatası verir).
- Risk talepleri `api/risk-assessment.ts` içinde sayılır; il, seviye ve yapı türü birbirine bağlanmadan ayrı sayılır.

## SEO

- Site adresi `SITE.url` (`src/content/site.ts`). Sayfa başı verileri (başlık, açıklama, canonical, hreflang, Open Graph, JSON-LD) tek yerde üretilir: `src/seo/head.ts`. Metinler `meta.<sayfa>` anahtarlarındadır; hizmetlerin menü başlığından ayrıdır.
- Derlemede `scripts/vite-seo-pages.ts` her sayfa ve dil için ayrı HTML (`dist/about.html` vb.), `404.html`, `app-shell.html`, `sitemap.xml` ve `robots.txt` üretir. Tarayıcıda site içi geçişlerde `applyHead` aynı etiketleri yazar.
- `vercel.json`: `cleanUrls`, `trailingSlash: false`; tümünü yakalayan rewrite yoktur. Blog yazıları ve panel `app-shell` dosyasına yönlendirilir, eşleşmeyen adres gerçek 404 döner. Yeni sayfa `ROUTES` içine eklenince HTML'i ve site haritası kaydı kendiliğinden üretilir; dinamik yeni adres gerekiyorsa rewrite eklenir.
- Türkçe adresler Türkçe arama terimleriyle yazılır (`/hizmetler/yildirim-risk-analizi`). Yayındaki bir adres değişirse eskisi `vercel.json` `redirects` listesine kalıcı yönlendirme olarak eklenir; build, yönlendirme hedefi geçerli bir sayfa değilse durur.
- Blog yazılarının haritası `/sitemap-blog.xml` (`server/sitemap.ts`). İngilizcesi boş yazının İngilizce adresi Türkçeye canonical verir, haritada yalnızca Türkçesi yer alır.
- `head.ts` ve onun import ettiği dosyalar derleme betiği tarafından Node kurallarıyla denetlenir; göreli importlar uzantılı yazılır.

## Mobil Uyumluluk

Site tam mobil uyumlu (full responsive) olmak zorundadır. Bu kural her bölüm ve bileşen için geçerlidir.

- Mobil öncelikli tasarlanır; 320 px genişlikten geniş masaüstü ekranlara kadar, dikey ve yatay yönde sorunsuz çalışır.
- Sayfada yatay taşma ve yatay kaydırma olmaz. Geniş tablolar mobilde okunur bir düzene dönüşür.
- Dokunma hedefleri en az 44×44 px olur. Hiçbir bilgi veya işlev yalnızca hover'a bağlı değildir.
- Metinler yakınlaştırma gerektirmeden okunur; görsel içine gömülü küçük yazılara güvenilmez.
- Görseller ekran boyutuna uygun çözünürlükte (`srcset`/`sizes`) sunulur ve mobil performans gözetilir.
- Güvenli alanlar (`env(safe-area-inset-*)`) ve `prefers-reduced-motion` desteklenir.

## Kod Kuralları

- Dosya ve tanımlayıcılar İngilizce, kod yorumları Türkçe. `any` kullanılmaz.
- Koda gömülü statik metin yoktur. `alt`, `aria-label` dahil her metin `src/locales/<dil>/` dosyalarından gelir.
- Diller Türkçe (`/`) ve İngilizce (`/en`); dilin tek kaynağı adrestir. Anahtarlar `tr` ile birebir aynı olur (`npm run i18n:check`). Sayfa adresleri `src/content/navigation.ts` içindedir.
- Dile bağlı olmayan marka verileri (marka adı, logo) `src/content/site.ts` içinde tutulur.
- İletişim bilgileri (e-posta, telefon, WhatsApp, adres) yalnızca `src/content/contact.ts` içinden kullanılır.
- Hizmet metinleri `services.<id>` altındadır; `system`, `field`, `measurement` taslaktır ve firma onayı bekler.
- Giriş animasyonları yükleme ekranı ve perde kalkınca başlar (`src/animations/pageGate.ts`).
- GSAP, React içinde `useGSAP` ve `scope` ile yazılır. Eklentiler `src/animations/gsap.ts` içinden import edilir.

## Renk Paleti

Projede **yalnızca** aşağıdaki altı renk kullanılır. Yeni renk, ara ton veya paletten türetilmemiş gradient eklenmez. Gerekirse önce kullanıcıya sorulur.

| Renk | HEX | Ton |
| --- | --- | --- |
| Gece mavisi | `#01132F` | En koyu lacivert |
| Lacivert | `#001A3D` | Koyu lacivert |
| Mavi | `#007BFF` | Doygun ana mavi |
| Camgöbeği | `#00D9FF` | Parlak açık mavi |
| Gri mavi | `#B8C5D6` | Soluk, nötr mavi-gri |
| Kırık beyaz | `#F8FAFF` | Mavimsi beyaz |

- Renkler koda HEX olarak yazılmaz, `src/styles/tokens.css` içindeki token'lardan kullanılır: `--color-night`, `--color-navy`, `--color-blue`, `--color-cyan`, `--color-mist`, `--color-white`.
- Tek istisna WhatsApp yeşilidir (`#25D366`, `--color-whatsapp`): yalnızca sabit WhatsApp düğmesinin zemininde kullanılır (kullanıcı kararı). Üzerindeki simge beyazdır (kontrast kuralının bilinçli istisnası, kullanıcı kararı).
- Saydamlık gerekirse aynı rengin alfa değerli hâli kullanılır (ör. `color-mix(in srgb, var(--color-blue) 40%, transparent)`), yeni bir renk sayılmaz.

### Kontrast (WCAG 2.2 AA)

Normal metin için en az 4.5:1, büyük metin (24 px+ veya 18.66 px+ kalın) ve arayüz öğeleri için en az 3:1 gerekir.

- `#F8FAFF`, `#B8C5D6` ve `#00D9FF`, koyu zeminlerde (`#01132F`, `#001A3D`) her boyutta metin için uygundur.
- `#007BFF`, `#01132F` üzerinde normal metne uygundur (4.65). `#001A3D` (4.34) ve `#F8FAFF` (3.81) üzerinde yalnızca büyük metin ve arayüz öğelerinde kullanılır.
- `#B8C5D6` ve `#00D9FF`, `#F8FAFF` üzerinde metin veya anlam taşıyan öğe olarak kullanılmaz (yaklaşık 1.6).
- `#01132F` ile `#001A3D` arasında kontrast yoktur (1.07). Yalnızca zemin katmanlarını ayırmak için yan yana kullanılırlar.
