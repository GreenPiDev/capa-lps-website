import { IMAGE_SIZES, type PostImage } from '../../../shared/blog';

interface PostCoverProps {
  image: PostImage;
  sizes: string;
  className?: string;
  /** İlk ekranda görünen görsel ertelenmez. */
  priority?: boolean;
}

/** Yazının kapak görseli. Başlık yanında yazıldığı için görsel dekoratiftir. */
export function PostCover({ image, sizes, className, priority = false }: PostCoverProps) {
  const scale = Math.min(1, IMAGE_SIZES.thumbMaxEdge / Math.max(image.width, image.height));

  return (
    <img
      className={className}
      src={image.url}
      srcSet={`${image.thumbUrl} ${Math.round(image.width * scale)}w, ${image.url} ${image.width}w`}
      sizes={sizes}
      width={image.width}
      height={image.height}
      alt=""
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : undefined}
      decoding="async"
    />
  );
}
