import { IMAGES } from '../../content/images';
import styles from './BackdropImage.module.css';
import { Picture } from './Picture';

/**
 * Sayfa girişlerinin arkasında saydam duran ortak süs görseli.
 * Üst öğe `position: relative` ve `isolation: isolate` olmalıdır.
 */
export function BackdropImage({ className }: { className?: string }) {
  return (
    <Picture
      className={className ? `${styles.image} ${className}` : styles.image}
      image={IMAGES.risk}
      alt=""
      sizes="100vw"
      loading="eager"
    />
  );
}
