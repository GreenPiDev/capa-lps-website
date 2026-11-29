import type { ComponentProps } from 'react';
import { Link } from 'react-router';
import styles from './Button.module.css';

interface BaseProps {
  variant?: 'primary' | 'ghost';
  /** `icon`: yalnızca simge taşıyan kare buton; `aria-label` verilmelidir. */
  size?: 'md' | 'sm' | 'icon';
  /** Yalnızca yerleşim için; görünüm `variant` ve `size` ile belirlenir. */
  className?: string;
}

type ButtonProps = BaseProps &
  (
    | (Omit<ComponentProps<typeof Link>, 'className'> & { href?: never })
    | (Omit<ComponentProps<'a'>, 'className' | 'href'> & { href: string; to?: never })
    | (Omit<ComponentProps<'button'>, 'className'> & { href?: never; to?: never })
  );

/** Sitenin ortak butonu: `to` verilirse sayfa bağlantısı, `href` verilirse düz bağlantı, aksi hâlde `button` olur. */
export function Button({ variant = 'primary', size = 'md', className, ...props }: ButtonProps) {
  const classes = [styles.button, styles[variant], styles[size], className].filter(Boolean).join(' ');

  if (props.to !== undefined) return <Link {...props} className={classes} />;
  if (props.href !== undefined) return <a {...props} className={classes} />;
  return <button type="button" {...props} className={classes} />;
}
