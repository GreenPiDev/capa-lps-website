import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { AdminPost } from '../../../shared/blog';
import { Button } from '../../components/ui/Button';
import { deletePost } from './adminApi';
import styles from './Admin.module.css';
import { AdminDialog } from './AdminDialog';
import { errorKey } from './errorKey';

interface DeletePostDialogProps {
  post: AdminPost;
  onClose: () => void;
  onDeleted: (id: string) => void;
}

/** Silme onayı. Tarayıcının `confirm` penceresi yerine panelin kendi penceresi kullanılır. */
export function DeletePostDialog({ post, onClose, onDeleted }: DeletePostDialogProps) {
  const { t } = useTranslation('admin');
  const [error, setError] = useState<ReturnType<typeof errorKey> | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const confirm = async () => {
    setIsBusy(true);
    setError(null);
    try {
      await deletePost(post.id);
      onDeleted(post.id);
    } catch (cause) {
      setError(errorKey(cause));
      setIsBusy(false);
    }
  };

  return (
    <AdminDialog title={t('delete.title')} isBusy={isBusy} onClose={onClose}>
      <div className={styles.form}>
        <p>{t('delete.body', { title: post.title.tr })}</p>
        <p className={styles.alert} role="alert">
          {error && t(error)}
        </p>
        <div className={styles.actions}>
          <Button variant="ghost" size="sm" onClick={onClose} disabled={isBusy}>
            {t('delete.cancel')}
          </Button>
          <Button size="sm" onClick={() => void confirm()} disabled={isBusy}>
            {t(isBusy ? 'delete.deleting' : 'delete.confirm')}
          </Button>
        </div>
      </div>
    </AdminDialog>
  );
}
