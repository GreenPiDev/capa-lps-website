import { type CSSProperties, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useParams } from 'react-router';
import { POST_PAGE_PREFIX } from '../../../shared/stats';
import { trackView } from '../../analytics/stats';
import { ScrollTrigger } from '../../animations/gsap';
import { BackdropImage } from '../../components/ui/BackdropImage';
import { Button } from '../../components/ui/Button';
import { ROUTES } from '../../content/navigation';
import { getLocaleFromPathname } from '../../i18n/locale';
import { applyHead } from '../../seo/applyHead';
import { getNotFoundHead, getPostHead } from '../../seo/head';
import { SEO_MESSAGES } from '../../seo/messages';
import { NotFoundPage } from '../NotFound/NotFoundPage';
import { usePost } from './blogApi';
import { formatDate, localized } from './format';
import { PostCover } from './PostCover';
import styles from './PostPage.module.css';

/** Başka yazıya geçince sayfa baştan kurulur. */
export function PostRoute() {
  const { slug = '' } = useParams();
  return <PostPage key={slug} slug={slug.toLowerCase()} />;
}

/** Tek yazı (`/blog/<slug>`). İçerik düz metindir: boş satır paragraf ayırır. */
function PostPage({ slug }: { slug: string }) {
  const { t } = useTranslation();
  const locale = getLocaleFromPathname(useLocation().pathname);
  const post = usePost(slug);
  const data = post.status === 'ready' ? post.data : null;

  const isNotFound = post.status === 'notFound';
  useEffect(() => {
    if (data) applyHead(getPostHead(data, locale, SEO_MESSAGES[locale]));
    else if (isNotFound) applyHead(getNotFoundHead(locale, SEO_MESSAGES[locale]));
    ScrollTrigger.refresh();
  }, [data, isNotFound, locale]);

  // Yalnızca gerçekten açılan yazı sayılır, bulunamayan adres sayılmaz.
  const isLoaded = data !== null;
  useEffect(() => {
    if (isLoaded) trackView(`${POST_PAGE_PREFIX}${slug}`, locale);
  }, [isLoaded, slug, locale]);

  if (isNotFound) return <NotFoundPage />;

  const title = data ? localized(data.title, locale) : '';

  return (
    <article className={styles.article} aria-busy={post.status === 'loading'}>
      <BackdropImage />
      {data ? (
        <>
          {/* Başlığın tek satıra sığacağı punto, karakter sayısından hesaplanır. */}
          <header className={styles.header} style={{ '--title-length': title.length } as CSSProperties}>
            <time className={styles.date} dateTime={data.createdAt}>
              {formatDate(data.createdAt, locale)}
            </time>
            <h1 className={styles.title}>{title}</h1>
          </header>
          <div className={styles.content}>
            <PostCover className={styles.cover} image={data.image} sizes="(min-width: 900px) 48vw, 100vw" priority />
            {localized(data.content, locale)
              .split(/\n\s*\n/)
              .map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
          </div>
        </>
      ) : (
        <p className={styles.message} role="status">
          {t(post.status === 'loading' ? 'blog.loading' : 'blog.error')}
        </p>
      )}
      <div className={styles.footer}>
        <Button to={ROUTES.blog[locale]} variant="ghost">
          {t('blog.back')}
        </Button>
      </div>
    </article>
  );
}
