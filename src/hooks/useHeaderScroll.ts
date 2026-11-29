import { useEffect, useState } from 'react';

const SCROLLED_AFTER = 24;
const HIDE_AFTER = 240;
// Küçük titreşimlerde üst bar açılıp kapanmaz.
const DIRECTION_THRESHOLD = 6;

/** Üst bar aşağı kaydırırken gizlenir, yukarı kaydırırken geri gelir. */
export function useHeaderScroll() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isHidden, setIsHidden] = useState(false);

  useEffect(() => {
    let previous = window.scrollY;

    const handleScroll = () => {
      const current = window.scrollY;
      setIsScrolled(current > SCROLLED_AFTER);
      if (Math.abs(current - previous) < DIRECTION_THRESHOLD) return;
      setIsHidden(current > previous && current > HIDE_AFTER);
      previous = current;
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return { isScrolled, isHidden };
}
