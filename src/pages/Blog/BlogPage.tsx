import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';
import type { PostSummary } from '../../../shared/blog';
import { ScrollTrigger } from '../../animations/gsap';
import { PageHero } from '../../components/layout/PageHero/PageHero';
import { getPostPath } from '../../content/navigation';
import { getLocaleFromPathname, type Locale } from '../../i18n/locale';
import { usePosts } from './blogApi';
import styles from './BlogPage.module.css';
import { formatDate, localized } from './format';
import { PostCover } from './PostCover';

function PostCard({ post, locale }: { post: PostSummary; locale: Locale }) {
  const { t } = useTranslation();

  return (
    <li>
      <Link className={styles.card} to={getPostPath(post.slug, locale)}>
        <div className={styles.frame}>
          <PostCover
            className={styles.cover}
            image={post.image}
            sizes="(min-width: 1300px) 25vw, (min-width: 850px) 50vw, 100vw"
          />
        </div>
        <div className={styles.body}>
          <time className={styles.date} dateTime={post.createdAt}>
            {formatDate(post.createdAt, locale)}
          </time>
          <h2 className={styles.title}>{localized(post.title, locale)}</h2>
          <p className={styles.excerpt}>{localized(post.excerpt, locale)}</p>
          <span className={styles.more}>
            {t('blog.readMore')} <span aria-hidden="true">→</span>
          </span>
        </div>
      </Link>
    </li>
  );
}

export function BlogPage() {
  const { t } = useTranslation();
  const locale = getLocaleFromPathname(useLocation().pathname);
  const posts = usePosts();

  // Yazılar gelince sayfa uzar, kaydırma tetikleyicileri yeniden hesaplanır.
  useEffect(() => {
    ScrollTrigger.refresh();
  }, [posts.status]);

  return (
    <div className={styles.page}>
      <PageHero title={t('pages.blog.title')} lead={t('pages.blog.lead')} compact />
      <section className={styles.section} aria-label={t('blog.listLabel')} aria-busy={posts.status === 'loading'}>
        {posts.status === 'ready' && posts.data.length > 0 ? (
          <ul className={styles.list}>
            {posts.data.map((post) => (
              <PostCard key={post.id} post={post} locale={locale} />
            ))}
          </ul>
        ) : (
          <p className={styles.message} role="status">
            {t(posts.status === 'loading' ? 'blog.loading' : posts.status === 'ready' ? 'blog.empty' : 'blog.error')}
          </p>
        )}
      </section>
    </div>
  );
}
