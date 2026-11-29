import { FULL_IMAGES, IMAGES, type ResponsiveImage } from './images';
import type { ServiceId } from './navigation';

interface Service {
  id: ServiceId;
  image: ResponsiveImage;
  /** Sayfanın geniş görseli. Kaynağı büyütülünce bulanıklaşan hizmetlerde boş bırakılır. */
  banner?: ResponsiveImage;
  /** Tıklayınca büyüyen tam görsel; yalnızca firmanın görsel verdiği hizmetlerde vardır. */
  full?: ResponsiveImage;
}

// Metinler `services.<id>` çevirisinden gelir.
// DİKKAT: `system`, `field` ve `measurement` metinleri taslaktır, firma onayı bekler.
export const SERVICES: readonly Service[] = [
  { id: 'system', image: IMAGES.report, banner: IMAGES.risk },
  { id: 'risk', image: IMAGES.risk, banner: IMAGES.risk, full: FULL_IMAGES.risk },
  { id: 'project', image: IMAGES.project, full: FULL_IMAGES.project },
  { id: 'earthing', image: IMAGES.earthing, banner: IMAGES.supply, full: FULL_IMAGES.earthing },
  { id: 'spd', image: IMAGES.spd, banner: IMAGES.spd, full: FULL_IMAGES.spd },
  { id: 'field', image: IMAGES.install, banner: IMAGES.report },
  { id: 'measurement', image: IMAGES.supply, banner: IMAGES.supply },
];

export function getService(id: ServiceId): Service {
  const service = SERVICES.find((item) => item.id === id);
  if (!service) throw new Error(`Bilinmeyen hizmet: ${id}`);
  return service;
}

export const FEATURED_SERVICES = (['risk', 'project', 'earthing', 'spd'] as const).map(getService);
export const OTHER_SERVICES = ['system', 'field', 'measurement'] as const satisfies readonly ServiceId[];

export const PROCESS_STEPS = [
  { id: 'risk', image: IMAGES.risk },
  { id: 'project', image: IMAGES.project },
  { id: 'supply', image: IMAGES.supplyStep },
  { id: 'install', image: IMAGES.install },
  { id: 'report', image: IMAGES.report },
] as const satisfies ReadonlyArray<{ id: string; image: ResponsiveImage }>;
