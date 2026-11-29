import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CATALOG_PAGE_COUNT } from '../../content/catalog';
import { useScrollLock } from '../../hooks/useSmoothScroll';
import type { Locale } from '../../i18n/locale';
import button from '../ui/Button.module.css';
import viewer from '../ui/ImageViewer.module.css';
import { PageImage } from './PageImage';
import styles from './PageZoom.module.css';

interface PageZoomProps {
  locale: Locale;
  page: number;
  onPageChange: (page: number) => void;
}

/** Tabloları rahat okumak için tek sayfayı tam ekran açar; yakınlaştırılıp gezilebilir. */
export function PageZoom({ locale, page, onPageChange }: PageZoomProps) {
  const { t } = useTranslation();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState<number | null>(null);
  const [isZoomed, setIsZoomed] = useState(false);

  useScrollLock(current !== null);

  const show = (target: number) => {
    setCurrent(target);
    stageRef.current?.scrollTo(0, 0);
  };

  const open = () => {
    dialogRef.current?.showModal();
    show(page);
  };

  // Kapanınca kitap, son bakılan sayfaya gider.
  const handleClose = () => {
    if (current !== null) onPageChange(current);
    setCurrent(null);
    setIsZoomed(false);
  };

  return (
    <>
      <button type="button" className={button.ghost} onClick={open}>
        {t('catalog.zoom')}
      </button>

      <dialog
        ref={dialogRef}
        className={viewer.dialog}
        aria-label={t('catalog.viewerLabel')}
        onClose={handleClose}
        data-lenis-prevent
      >
        <div className={viewer.bar}>
          <button
            type="button"
            className={viewer.control}
            aria-pressed={isZoomed}
            onClick={() => setIsZoomed((zoom) => !zoom)}
          >
            {t(isZoomed ? 'viewer.zoomOut' : 'viewer.zoomIn')}
          </button>
          <button type="button" className={viewer.control} onClick={() => dialogRef.current?.close()}>
            {t('viewer.close')}
          </button>
        </div>

        <div ref={stageRef} className={styles.stage} data-zoomed={isZoomed} tabIndex={0}>
          {current !== null && <PageImage locale={locale} page={current} sizes="200vw" />}
        </div>

        {current !== null && (
          <div className={styles.nav}>
            <button
              type="button"
              className={viewer.control}
              disabled={current <= 1}
              onClick={() => show(current - 1)}
              aria-label={t('catalog.previous')}
            >
              <span aria-hidden="true">←</span>
            </button>
            <p>{t('catalog.position', { page: current, total: CATALOG_PAGE_COUNT })}</p>
            <button
              type="button"
              className={viewer.control}
              disabled={current >= CATALOG_PAGE_COUNT}
              onClick={() => show(current + 1)}
              aria-label={t('catalog.next')}
            >
              <span aria-hidden="true">→</span>
            </button>
          </div>
        )}
      </dialog>
    </>
  );
}
