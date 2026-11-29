import { CurrentRail } from '../../ui/CurrentRail';
import styles from './Earthing.module.css';

// Toprak elektrodundan yayılan yarım halkaların yarıçapları (viewBox: 0 0 400 150, merkez x=200).
const RINGS = [36, 76, 128, 190];

/** İletkenin sonu: akım ortaya döner, toprak çubuğuna iner ve halkalar hâlinde dağılır. */
export function Earthing() {
  return (
    <div className={styles.earthing} data-earthing aria-hidden="true">
      <CurrentRail axis="down" className={styles.trunk} name="trunk" />
      <CurrentRail axis="right" className={styles.across} name="across" />
      <CurrentRail axis="down" className={styles.drop} name="drop" />
      <svg className={styles.soil} viewBox="0 0 400 150" preserveAspectRatio="xMidYMin meet">
        {RINGS.map((radius, index) => (
          <path
            key={radius}
            className={styles.ring}
            d={`M${200 - radius} 1 A${radius} ${radius * 0.7} 0 0 0 ${200 + radius} 1`}
            strokeOpacity={1 - index * 0.22}
            data-ring
          />
        ))}
        {/* Sıfır genişlikli bir çizgide gölge filtresi çizimi yok edebildiği için çubuk dikdörtgendir. */}
        <rect className={styles.rod} x={197} y={0} width={6} height={76} rx={3} data-rod />
      </svg>
    </div>
  );
}
