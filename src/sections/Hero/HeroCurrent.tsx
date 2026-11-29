import { CurrentRail } from '../../components/ui/CurrentRail';
import styles from './HeroCurrent.module.css';

/** İletkenin başlangıcı: modelin altındaki bağlantı noktasından sol kenara, oradan sayfanın altına iner. */
export function HeroCurrent() {
  return (
    <>
      <span className={styles.origin} aria-hidden="true" />
      <CurrentRail axis="left" className={styles.across} />
      <CurrentRail axis="down" className={styles.down} />
    </>
  );
}
