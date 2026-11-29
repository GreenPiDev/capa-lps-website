// Görseller `public/images/home/` altında, `<ad>-<genişlik>.webp` adıyla durur.
export interface ResponsiveImage {
  src: string;
  srcSet: string;
  width: number;
  height: number;
}

export function responsive(base: string, widths: readonly number[], width: number, height: number): ResponsiveImage {
  const path = (size: number) => `${base}-${size}.webp`;
  return {
    src: path(widths[widths.length - 1]),
    srcSet: widths.map((size) => `${path(size)} ${size}w`).join(', '),
    width,
    height,
  };
}

function homeImage(name: string, widths: readonly number[], width: number, height: number): ResponsiveImage {
  return responsive(`/images/home/${name}`, widths, width, height);
}

/** Firmanın hazırladığı, içinde başlık ve etiket bulunan görselin tamamı. */
function fullImage(name: string): ResponsiveImage {
  return responsive(`/images/services/${name}-full`, [960, 1672, 2560], 1672, 941);
}

export const FULL_IMAGES = {
  risk: fullImage('risk'),
  project: fullImage('project'),
  earthing: fullImage('earthing'),
  spd: fullImage('spd'),
} as const;

export const IMAGES = {
  hero: homeImage('hero', [480, 850, 1280, 1700], 850, 941),
  risk: homeImage('risk', [480, 900, 1400, 1800], 900, 556),
  project: homeImage('project', [461, 922], 461, 443),
  supply: homeImage('supply', [640, 1100, 1615, 2400], 1615, 455),
  /** Süreç kartı için tedarik görselinin orta kesiti; geniş hâli kartta büyütülüp bulanıklaşır. */
  supplyStep: homeImage('supply-step', [826, 1652], 826, 455),
  install: homeImage('install', [492, 984], 492, 286),
  report: homeImage('report', [480, 692, 1384], 692, 611),
  earthing: homeImage('earthing', [480, 790, 1580], 790, 455),
  spd: homeImage('spd', [640, 1100, 1672, 2400], 1672, 517),
} as const;

/** Katalog sayfaları dile göre değişir. */
export function catalogImage(locale: 'tr' | 'en', index: 1 | 2 | 3): ResponsiveImage {
  return homeImage(`catalog-${locale}-${index}`, [360, 640], 1055, 1491);
}
