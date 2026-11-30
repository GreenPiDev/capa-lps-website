import { type ReactNode, useEffect, useId, useRef } from 'react';
import styles from './Admin.module.css';

interface AdminDialogProps {
  title: string;
  /** İşlem sürerken Escape pencereyi kapatmaz. */
  isBusy: boolean;
  onClose: () => void;
  children: ReactNode;
}

/**
 * Yerel `dialog`: odak tuzağı, Escape ve arka planın erişilemez olması tarayıcıdan gelir. Bileşen bağlanınca açılır,
 * kapatmak için üst bileşen onu kaldırır. Yazılanlar yanlışlıkla kaybolmasın diye dışarı tıklamak kapatmaz.
 */
export function AdminDialog({ title, isBusy, onClose, children }: AdminDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        if (!isBusy) onClose();
      }}
    >
      <h2 id={titleId} className={styles.dialogTitle}>
        {title}
      </h2>
      {children}
    </dialog>
  );
}
