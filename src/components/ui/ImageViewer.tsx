import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { ResponsiveImage } from '../../content/images';
import { useScrollLock } from '../../hooks/useSmoothScroll';
import { Button } from './Button';
import styles from './ImageViewer.module.css';
import { Picture } from './Picture';

/** Görselin tamamını gösteren önizleme; tıklayınca tam ekran açılır, yakınlaştırılıp gezilebilir. */
export function ImageViewer({ image, alt }: { image: ResponsiveImage; alt: string }) {
  const { t } = useTranslation();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [isZoomed, setIsZoomed] = useState(false);

  useScrollLock(isOpen);

  const open = () => {
    dialogRef.current?.showModal();
    setIsOpen(true);
  };

  return (
    <>
      <button type="button" className={styles.preview} onClick={open}>
        <Picture image={image} alt={alt} sizes="(min-width: 1200px) 1100px, 100vw" />
        <span className={styles.badge}>{t('viewer.open')}</span>
      </button>

      <dialog
        ref={dialogRef}
        className={styles.dialog}
        aria-label={alt}
        onClose={() => {
          setIsOpen(false);
          setIsZoomed(false);
        }}
        data-lenis-prevent
      >
        <div className={styles.bar}>
          <Button variant="ghost" size="sm" aria-pressed={isZoomed} onClick={() => setIsZoomed((zoom) => !zoom)}>
            {t(isZoomed ? 'viewer.zoomOut' : 'viewer.zoomIn')}
          </Button>
          <Button variant="ghost" size="sm" onClick={() => dialogRef.current?.close()}>
            {t('viewer.close')}
          </Button>
        </div>
        <div className={styles.stage} data-zoomed={isZoomed} tabIndex={0}>
          {isOpen && <Picture image={image} alt={alt} sizes="200vw" loading="eager" />}
        </div>
      </dialog>
    </>
  );
}
