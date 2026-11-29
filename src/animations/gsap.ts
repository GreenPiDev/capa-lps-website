import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { CustomEase } from 'gsap/CustomEase';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';

gsap.registerPlugin(useGSAP, CustomEase, ScrollTrigger, SplitText);

/** Ortak süre ve yumuşatma değerleri (saniye). */
export const MOTION = {
  ease: 'expo.out',
  curtainEase: 'expo.inOut',
  fast: 0.3,
  slow: 1.2,
  stagger: 0.08,
  curtain: 0.8,
  // Sayfa geçiş perdesi, yükleme ekranının perdesinden hızlıdır.
  transition: 0.65,
  transitionText: 0.5,
  transitionStagger: 0.07,
  transitionHold: 0.1,
} as const;

export const MEDIA = {
  motion: '(prefers-reduced-motion: no-preference)',
  reduced: '(prefers-reduced-motion: reduce)',
  finePointer: '(hover: hover) and (pointer: fine)',
} as const;

export { CustomEase, gsap, ScrollTrigger, SplitText, useGSAP };
