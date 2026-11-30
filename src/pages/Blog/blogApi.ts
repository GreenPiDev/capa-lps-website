import { useEffect, useState } from 'react';
import type { Post, PostSummary } from '../../../shared/blog';

export type BlogState<T> = { status: 'loading' } | { status: 'error' } | { status: 'notFound' } | { status: 'ready'; data: T };

/** Herkese açık blog uçlarından (`server/blog.ts`) okur. `path` değişince bileşen `key` ile yeniden kurulmalıdır. */
function useBlogRequest<T>(path: string, field: 'posts' | 'post'): BlogState<T> {
  const [state, setState] = useState<BlogState<T>>({ status: 'loading' });

  useEffect(() => {
    const controller = new AbortController();
    const load = async () => {
      const response = await fetch(path, { signal: controller.signal, headers: { Accept: 'application/json' } });
      if (response.status === 404) return setState({ status: 'notFound' });
      if (!response.ok) throw new Error(`Blog isteği başarısız: ${response.status}`);
      const body = (await response.json()) as Record<string, T>;
      setState({ status: 'ready', data: body[field] });
    };
    load().catch(() => {
      if (!controller.signal.aborted) setState({ status: 'error' });
    });
    return () => controller.abort();
  }, [path, field]);

  return state;
}

export const usePosts = () => useBlogRequest<PostSummary[]>('/api/blog', 'posts');
export const usePost = (slug: string) => useBlogRequest<Post>(`/api/blog/${encodeURIComponent(slug)}`, 'post');
