import type { ImgHTMLAttributes } from 'react';
import type { ResponsiveImage } from '../../content/images';

type PictureProps = Omit<ImgHTMLAttributes<HTMLImageElement>, 'src' | 'srcSet' | 'width' | 'height'> & {
  image: ResponsiveImage;
  alt: string;
  sizes: string;
};

/** Ekrana uygun genişliği seçen görsel. Ölçüler verildiği için yüklenirken sayfa kaymaz. */
export function Picture({ image, alt, loading = 'lazy', ...props }: PictureProps) {
  return <img {...props} {...image} alt={alt} loading={loading} decoding="async" />;
}
