import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { AdminPost } from '../../../shared/blog';
import { Button } from '../../components/ui/Button';
import { formatDate } from '../Blog/format';
import styles from './Admin.module.css';
import { errorCode, fetchAdminPosts } from './adminApi';
import { useAdminContext } from './adminContext';
import { DeletePostDialog } from './DeletePostDialog';
import { errorKey } from './errorKey';
import { PostForm } from './PostForm';

type List =
  | { status: 'loading' }
  | { status: 'error'; key: ReturnType<typeof errorKey> }
  | { status: 'ready'; posts: AdminPost[] };

/** Blog yönetimi (`/admin-panel/blog`): listeleme, ekleme, düzenleme ve silme. */
export function AdminBlogPage() {
  const { t } = useTranslation('admin');
  const { expireSession } = useAdminContext();
  const [list, setList] = useState<List>({ status: 'loading' });
  /** `undefined`: form kapalı, `null`: yeni yazı. */
  const [editing, setEditing] = useState<AdminPost | null | undefined>(undefined);
  const [deleting, setDeleting] = useState<AdminPost | null>(null);
  const [notice, setNotice] = useState('');
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    let isActive = true;
    fetchAdminPosts()
      .then((posts) => isActive && setList({ status: 'ready', posts }))
      .catch((error: unknown) => {
        if (!isActive) return;
        if (errorCode(error) === 'unauthorized') expireSession();
        else setList({ status: 'error', key: errorKey(error) });
      });
    return () => {
      isActive = false;
    };
  }, [reloadCount, expireSession]);

  const updatePosts = (change: (posts: AdminPost[]) => AdminPost[]) =>
    setList((current) => (current.status === 'ready' ? { ...current, posts: change(current.posts) } : current));

  const handleSaved = (saved: AdminPost) => {
    const isEdit = Boolean(editing);
    updatePosts((posts) => (isEdit ? posts.map((post) => (post.id === saved.id ? saved : post)) : [saved, ...posts]));
    setEditing(undefined);
    setNotice(t(isEdit ? 'status.updated' : 'status.published'));
  };

  const handleDeleted = (id: string) => {
    updatePosts((posts) => posts.filter((post) => post.id !== id));
    setDeleting(null);
    setNotice(t('status.deleted'));
  };

  return (
    <>
      <div className={styles.titleRow}>
        <h1 className={styles.heading}>{t('posts.title')}</h1>
        <Button size="sm" onClick={() => setEditing(null)} disabled={list.status !== 'ready'}>
          {t('posts.add')}
        </Button>
      </div>
      <p className={styles.notice} role="status">
        {notice}
      </p>

      {list.status === 'loading' && <p className={styles.muted}>{t('loading')}</p>}

      {list.status === 'error' && (
        <div className={styles.errorBox} role="alert">
          <p>{t(list.key)}</p>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setList({ status: 'loading' });
              setReloadCount((count) => count + 1);
            }}
          >
            {t('posts.retry')}
          </Button>
        </div>
      )}

      {list.status === 'ready' && list.posts.length === 0 && <p className={styles.muted}>{t('posts.empty')}</p>}

      {list.status === 'ready' && list.posts.length > 0 && (
        <ul className={styles.list} aria-label={t('posts.title')}>
          {list.posts.map((post) => (
            <li key={post.id} className={styles.item}>
              <img className={styles.thumb} src={post.image.thumbUrl} alt="" loading="lazy" />
              <div className={styles.itemBody}>
                <h2 className={styles.itemTitle}>{post.title.tr}</h2>
                <p className={styles.hint}>
                  {formatDate(post.createdAt, 'tr')}
                  {(!post.title.en || !post.content.en) && ` · ${t('posts.englishMissing')}`}
                </p>
              </div>
              <div className={styles.actions}>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={t('posts.editLabel', { title: post.title.tr })}
                  onClick={() => setEditing(post)}
                >
                  {t('posts.edit')}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={t('posts.deleteLabel', { title: post.title.tr })}
                  onClick={() => setDeleting(post)}
                >
                  {t('posts.delete')}
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {editing !== undefined && <PostForm post={editing} onClose={() => setEditing(undefined)} onSaved={handleSaved} />}
      {deleting && <DeletePostDialog post={deleting} onClose={() => setDeleting(null)} onDeleted={handleDeleted} />}
    </>
  );
}
