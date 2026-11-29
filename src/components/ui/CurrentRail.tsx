import styles from './CurrentRail.module.css';

interface Props {
  /** Akımın ilerleme yönü. */
  axis: 'down' | 'right' | 'left';
  className: string;
  /** Aynı bölümde birden fazla parça varsa ayırt etmek için. */
  name?: string;
}

/**
 * Ana sayfa boyunca süren iletkenin bir parçası. Varsayılan hâli çizilidir;
 * kaydırmaya bağlama `animations/current.ts` ile yapılır. Konumunu kullanan bölüm verir.
 */
export function CurrentRail({ axis, className, name }: Props) {
  return (
    <span className={`${styles.rail} ${className}`} data-axis={axis} data-current={name} aria-hidden="true">
      <span className={styles.fill} data-current-fill />
      <span className={styles.runner} data-current-runner>
        <span className={styles.head} />
      </span>
    </span>
  );
}
