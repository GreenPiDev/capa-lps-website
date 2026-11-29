import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { MEDIA } from '../../animations/gsap';
import { onPageReveal } from '../../animations/pageGate';
import { Picture } from '../../components/ui/Picture';
import { IMAGES } from '../../content/images';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { Button } from '../../components/ui/Button';
import styles from './HeroScene.module.css';

// three.js ve modeller ayrı parça olarak, sayfa açıldıktan sonra yüklenir.
const HeroCanvas = lazy(() => import('../../scene/HeroCanvas'));

const MODEL_KEYS = ['warehouse', 'villa'] as const;

/* Zamanlamalar (ms) */
const MOUNT_DELAY = 900; // perde kalktıktan sonra: başlık animasyonu takılmasın
const STRIKE_DELAY = 2200; // model belirdikten sonra ilk yıldırım
const HOLD_DELAY = 2500; // yıldırım bittikten sonra modelin ekranda kaldığı süre
const FADE_DURATION = 700; // HeroScene.module.css'teki geçiş süresiyle aynı

type Stage = 'loading' | 'idle' | 'strike' | 'hold' | 'leaving';

function supportsWebGL(): boolean {
  const context = document.createElement('canvas').getContext('webgl2');
  context?.getExtension('WEBGL_lose_context')?.loseContext();
  return context !== null;
}

/** 3D sahne yüklenemez veya hata verirse yerine durağan görsel gösterilir. */
class SceneBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/** Hero'daki 3D modeller: sırayla belirir, yıldırım kendiliğinden düşer, sonra diğer modele geçilir. */
export function HeroScene() {
  const { t } = useTranslation();
  const rootRef = useRef<HTMLDivElement>(null);
  const flashRef = useRef<HTMLDivElement>(null);
  const nextRef = useRef<number | null>(null);
  const [canRender] = useState(supportsWebGL);
  const [isMounted, setIsMounted] = useState(false);
  const [isInView, setIsInView] = useState(true);
  const [isTabVisible, setIsTabVisible] = useState(() => !document.hidden);
  const [modelIndex, setModelIndex] = useState(0);
  const [strikes, setStrikes] = useState(() => MODEL_KEYS.map(() => 0));
  const [stage, setStage] = useState<Stage>('loading');

  const reducedMotion = useMediaQuery(MEDIA.reduced);
  const compact = useMediaQuery('(max-width: 899px), (pointer: coarse)');
  const active = isInView && isTabVisible;

  useEffect(() => {
    let timer = 0;
    const cancel = onPageReveal(() => {
      timer = window.setTimeout(() => setIsMounted(true), MOUNT_DELAY);
    });
    return () => {
      cancel();
      window.clearTimeout(timer);
    };
  }, []);

  // Hero ekrandan çıkınca ve sekme gizlenince çizim ve zamanlayıcılar durur.
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setIsInView(entry.isIntersecting));
    if (rootRef.current) observer.observe(rootRef.current);
    const onVisibility = () => setIsTabVisible(!document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const strike = useCallback(() => {
    nextRef.current = null;
    setStrikes((counts) => counts.map((count, index) => (index === modelIndex ? count + 1 : count)));
    setStage('strike');
  }, [modelIndex]);

  // Otomatik akış. "Hareketi azalt" tercihinde yıldırım yalnızca düğmeyle düşer.
  useEffect(() => {
    if (!active) return;

    if (stage === 'leaving') {
      const timer = window.setTimeout(() => {
        setModelIndex((index) => nextRef.current ?? (index + 1) % MODEL_KEYS.length);
        nextRef.current = null;
        setStage('loading');
      }, FADE_DURATION);
      return () => window.clearTimeout(timer);
    }

    if (reducedMotion) return;
    if (stage === 'idle') {
      const timer = window.setTimeout(strike, STRIKE_DELAY);
      return () => window.clearTimeout(timer);
    }
    if (stage === 'hold') {
      const timer = window.setTimeout(() => setStage('leaving'), HOLD_DELAY);
      return () => window.clearTimeout(timer);
    }
  }, [active, stage, reducedMotion, strike]);

  const handleReady = useCallback(() => setStage((current) => (current === 'loading' ? 'idle' : current)), []);
  const handleDone = useCallback(() => setStage((current) => (current === 'strike' ? 'hold' : current)), []);

  const show = (index: number) => {
    if (index === modelIndex) return;
    nextRef.current = index;
    setStage('leaving');
  };

  const fallback = <Picture className={styles.fallback} image={IMAGES.hero} alt={t('home.hero.imageAlt')} sizes="(min-width: 900px) 62vw, 100vw" />;
  const isReady = stage !== 'loading';

  // Paralaks katmanları durağan görselde de bulunur.
  if (!canRender) {
    return (
      <div className={styles.scene}>
        <div className={styles.media} data-anim="media">
          <div className={styles.depth} data-depth>
            {fallback}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div ref={rootRef} className={styles.scene} data-stage={stage}>
      <SceneBoundary fallback={fallback}>
        <div className={styles.media} data-anim="media">
          <div className={styles.depth} data-depth>
            <div className={styles.glow} />
            <div ref={flashRef} className={styles.flash} />
            <div
              className={styles.canvas}
              data-cursor="drag"
              data-visible={isReady && stage !== 'leaving'}
              role="img"
              aria-label={t(`home.hero.scene.${MODEL_KEYS[modelIndex]}`)}
            >
              {isMounted && (
                <Suspense fallback={null}>
                  <HeroCanvas
                    modelIndex={modelIndex}
                    strikes={strikes}
                    active={active}
                    compact={compact}
                    flashRef={flashRef}
                    onReady={handleReady}
                    onDone={handleDone}
                  />
                </Suspense>
              )}
            </div>
          </div>
        </div>

        <div className={styles.controls} data-anim="fade">
          {MODEL_KEYS.map((key, index) => (
            <button
              key={key}
              type="button"
              className={styles.dot}
              aria-label={t(`home.hero.scene.show.${key}`)}
              aria-pressed={index === modelIndex}
              onClick={() => show(index)}
            />
          ))}
          <Button variant="ghost" size="icon" className={styles.play} aria-label={t('home.hero.scene.play')} disabled={!isReady} onClick={strike}>
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
              <path d="M8 5.5v13l11-6.5z" fill="currentColor" />
            </svg>
          </Button>
        </div>
      </SceneBoundary>
    </div>
  );
}
