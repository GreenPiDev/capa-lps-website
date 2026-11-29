import { CHANNELS, STRIKE_POINT } from './lightningGeometry';
import styles from './LightningArt.module.css';

const { x, y } = STRIKE_POINT;

/** Yakalama ucuna düşen dallanmış yıldırım. Süs öğesidir; konumunu ve boyutunu kullanan bölüm verir. */
export function LightningArt({ className }: { className: string }) {
  return (
    <div className={`${styles.art} ${className}`} data-lightning>
      {/* Hale ayrı katmandadır: bulanıklık yalnızca ona uygulanır, kanal keskin kalır. */}
      {[styles.aura, styles.glow].map((layer) => (
        <svg key={layer} className={layer} viewBox="0 0 600 1000">
          {CHANNELS.filter(({ level }) => level < 2).map(({ line, level }) => (
            <path key={line} d={line} data-level={level} />
          ))}
          <circle cx={x} cy={y} r="14" />
        </svg>
      ))}
      <svg className={styles.core} viewBox="0 0 600 1000">
        {CHANNELS.map(({ body, level }) => (
          <path key={body} d={body} data-level={level} />
        ))}
        {/* Yakalama ucu ve indirme iletkeni */}
        <path className={styles.rod} d={`M${x} ${y} L${x - 4} ${y + 46} H${x + 4} Z`} />
        <path className={styles.conductor} d={`M${x} ${y + 46} V1000`} />
        <circle className={styles.spark} cx={x} cy={y} r="4.5" />
        <circle className={styles.ring} cx={x} cy={y} r="22" />
        <circle className={styles.ring} cx={x} cy={y} r="46" />
      </svg>
    </div>
  );
}
