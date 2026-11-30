import { type ChangeEvent, type FormEvent, useEffect, useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { type AdminPost, CONTENT_MAX, IMAGE_SIZES, TITLE_MAX } from '../../../shared/blog';
import { Button } from '../../components/ui/Button';
import type { Locale } from '../../i18n/locale';
import { savePost } from './adminApi';
import styles from './Admin.module.css';
import { AdminDialog } from './AdminDialog';
import { errorKey } from './errorKey';
import { LocaleTabs } from './LocaleTabs';
import { prepareImage } from './prepareImage';

interface PostFormProps {
  /** `null`: yeni yazı. */
  post: AdminPost | null;
  onClose: () => void;
  onSaved: (post: AdminPost) => void;
}

/** Yazı ekleme ve düzenleme. Türkçe başlık, içerik ve yeni yazıda görsel zorunludur. */
export function PostForm({ post, onClose, onSaved }: PostFormProps) {
  const { t } = useTranslation('admin');
  const formId = useId();
  const [activeLocale, setActiveLocale] = useState<Locale>('tr');
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState<ReturnType<typeof errorKey> | 'errors.imageRequired' | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  // Önizleme adresi yeni dosya seçilince ve pencere kapanınca serbest bırakılır.
  useEffect(
    () => () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    },
    [previewUrl],
  );

  const pickFile = (event: ChangeEvent<HTMLInputElement>) => {
    const picked = event.target.files?.[0] ?? null;
    setFile(picked);
    setPreviewUrl(picked ? URL.createObjectURL(picked) : null);
    setError(null);
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const read = (name: string) => String(data.get(name) ?? '').trim();
    const text = {
      title: { tr: read('title-tr'), en: read('title-en') },
      content: { tr: read('content-tr'), en: read('content-en') },
    };
    // Gizli sekmedeki alanı tarayıcı gösteremediği için zorunlu alanlar burada denetlenir.
    if (!post && !file) return setError('errors.imageRequired');
    if (!text.title.tr || !text.content.tr) {
      setActiveLocale('tr');
      return setError('errors.invalid');
    }

    setIsBusy(true);
    setError(null);
    try {
      const image = file ? await prepareImage(file, IMAGE_SIZES) : null;
      onSaved(await savePost(post?.id ?? null, text, image));
    } catch (cause) {
      setError(errorKey(cause));
      setIsBusy(false);
    }
  };

  const shownImage = previewUrl ?? post?.image.thumbUrl;

  return (
    <AdminDialog title={t(post ? 'form.editTitle' : 'form.createTitle')} isBusy={isBusy} onClose={onClose}>
      <form className={styles.form} onSubmit={submit} aria-busy={isBusy} noValidate>
        <label className={styles.field}>
          {t(post ? 'form.replaceImage' : 'form.image')}
          <input
            className={styles.input}
            type="file"
            accept="image/*"
            aria-required={!post}
            disabled={isBusy}
            onChange={pickFile}
          />
          <span className={styles.hint}>{t('form.imageHint')}</span>
        </label>
        {shownImage && <img className={styles.preview} src={shownImage} alt={t('form.previewAlt')} />}

        <LocaleTabs
          label={t('form.languagesLabel')}
          idPrefix={formId}
          active={activeLocale}
          onChange={setActiveLocale}
          tabLabel={(locale) => t(`form.languages.${locale}`)}
          renderPanel={(locale) => (
            <>
              <label className={styles.field}>
                {t('form.titleLabel')}
                <input
                  className={styles.input}
                  name={`title-${locale}`}
                  lang={locale}
                  maxLength={TITLE_MAX}
                  aria-required={locale === 'tr'}
                  disabled={isBusy}
                  defaultValue={post?.title[locale]}
                />
              </label>
              <label className={styles.field}>
                {t('form.contentLabel')}
                <textarea
                  className={`${styles.input} ${styles.textarea}`}
                  name={`content-${locale}`}
                  lang={locale}
                  rows={10}
                  maxLength={CONTENT_MAX}
                  aria-required={locale === 'tr'}
                  disabled={isBusy}
                  defaultValue={post?.content[locale]}
                />
              </label>
            </>
          )}
        />
        <p className={styles.hint}>{t('form.textHint')}</p>

        <p className={styles.alert} role="alert">
          {error && t(error)}
        </p>
        <div className={styles.actions}>
          <Button variant="ghost" size="sm" onClick={onClose} disabled={isBusy}>
            {t('form.cancel')}
          </Button>
          <Button type="submit" size="sm" disabled={isBusy}>
            {t(isBusy ? 'form.saving' : post ? 'form.save' : 'form.publish')}
          </Button>
        </div>
      </form>
    </AdminDialog>
  );
}
