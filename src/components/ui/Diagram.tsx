import styles from './Diagram.module.css';

export type DiagramKind = 'sphere' | 'angle' | 'mesh' | 'surgeHigh' | 'surgeMid' | 'surgeLow';

// Yöntem ve koruma kademesi çizimleri. Metin içermez; açıklama kartın kendisindedir.
// `data-draw` taşıyan çizgiler ekrana girerken çizilir.
const DRAWINGS: Record<DiagramKind, { accent: string[]; base: string[] }> = {
  sphere: {
    // Küre yakalama uçlarına dayanır, çatıya değmez.
    base: ['M20 130 H220', 'M40 130 V96 H200 V130', 'M60 96 V76', 'M180 96 V76'],
    accent: ['M20 51 A156 156 0 0 0 220 51'],
  },
  angle: {
    base: ['M20 130 H220', 'M120 130 V22'],
    accent: ['M120 22 L36 130', 'M120 22 L204 130', 'M120 52 A30 30 0 0 1 101 46'],
  },
  mesh: {
    base: ['M20 110 L80 40 H220 L160 110 Z'],
    accent: ['M50 75 H190', 'M55 110 L115 40', 'M90 110 L150 40', 'M125 110 L185 40'],
  },
  surgeHigh: {
    base: ['M20 118 H220', 'M20 40 H220'],
    accent: ['M20 118 H80 L104 12 L122 100 L138 82 L156 118 H220'],
  },
  surgeMid: {
    base: ['M20 118 H220', 'M20 40 H220'],
    accent: ['M20 118 H80 L106 58 L128 110 L146 102 L162 118 H220'],
  },
  surgeLow: {
    base: ['M20 118 H220', 'M20 40 H220'],
    accent: ['M20 118 H76 C96 118 100 92 120 92 S146 118 168 118 H220'],
  },
};

export function Diagram({ kind }: { kind: DiagramKind }) {
  const { base, accent } = DRAWINGS[kind];

  return (
    <svg className={styles.diagram} viewBox="0 0 240 140" aria-hidden="true">
      {base.map((path) => (
        <path key={path} className={styles.base} d={path} />
      ))}
      {accent.map((path) => (
        <path key={path} className={styles.accent} d={path} pathLength={1} data-draw />
      ))}
    </svg>
  );
}
