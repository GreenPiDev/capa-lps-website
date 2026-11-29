import type Lenis from 'lenis';
import { createContext, type RefObject, useContext, useEffect } from 'react';

export const SmoothScrollContext = createContext<RefObject<Lenis | null> | null>(null);

export function useSmoothScroll(): RefObject<Lenis | null> {
  const context = useContext(SmoothScrollContext);
  if (!context) throw new Error('useSmoothScroll, SmoothScrollProvider içinde kullanılmalı.');
  return context;
}

// Birden fazla bileşen aynı anda kilitleyebilir, kaydırma sonuncusu bırakınca açılır.
let lockCount = 0;

export function useScrollLock(locked: boolean): void {
  const lenisRef = useSmoothScroll();

  useEffect(() => {
    if (!locked) return;

    const root = document.documentElement;
    lockCount += 1;
    root.dataset.scrollLocked = 'true';
    lenisRef.current?.stop();
    // Lenis sonradan kurulabildiği için bırakma anındaki örnek okunur.
    const resume = () => lenisRef.current?.start();

    return () => {
      lockCount -= 1;
      if (lockCount > 0) return;
      delete root.dataset.scrollLocked;
      resume();
    };
  }, [locked, lenisRef]);
}
