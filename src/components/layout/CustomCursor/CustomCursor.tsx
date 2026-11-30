import { useRef } from 'react';
import { gsap, MEDIA, useGSAP } from '../../../animations/gsap';
import styles from './CustomCursor.module.css';

// Fare kullanılan cihazlarda çalışır. Yüksek karşıtlık modunda işletim sisteminin imleci korunur.
const ENABLED = `${MEDIA.finePointer} and (forced-colors: none)`;
// Dairenin fareyi takip süresi (saniye); tıklama noktası şaşmasın diye kısadır.
const FOLLOW = 0.15;

// Yazı alanlarında ve açılır listede, ayrıca üst katmanda açılan pencerelerde sistem imleci kullanılır.
// Aynı liste base.css içindeki `cursor: none` kuralında da vardır.
const NATIVE =
  'dialog, textarea, select, input:not([type="radio"], [type="checkbox"], [type="range"], [type="submit"], [type="button"])';
const INTERACTIVE = 'a[href], button, label, summary, input, [role="button"]';
const DRAGGABLE = '[data-cursor="drag"]';

type CursorState = 'default' | 'active' | 'drag';

function getState(target: Element): CursorState {
  const control = target.closest(INTERACTIVE);
  if (control) return control.matches(':disabled') ? 'default' : 'active';
  return target.closest(DRAGGABLE) ? 'drag' : 'default';
}

/** Altındaki rengin negatifini alan, daire biçimli özel imleç. */
export function CustomCursor() {
  const rootRef = useRef<HTMLDivElement>(null);
  const followerRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add({ enabled: ENABLED, reduced: MEDIA.reduced }, (context) => {
        const { enabled, reduced } = context.conditions ?? {};
        const root = rootRef.current;
        if (!enabled || !root) return;

        const html = document.documentElement;
        const follower = followerRef.current;
        // quickTo süre 0 iken konumu NaN yapar; hareket azaltmada daire doğrudan yerleştirilir.
        const createMover = (axis: 'x' | 'y'): ((value: number, start?: number) => void) => {
          if (reduced) return (value) => gsap.set(follower, { [axis]: value });
          const tween = gsap.quickTo(follower, axis, { duration: FOLLOW, ease: 'power3.out' });
          return (value, start) => void tween(value, start);
        };
        const moveX = createMover('x');
        const moveY = createMover('y');
        let isVisible = false;
        let isNative = false;

        const setVisible = (visible: boolean) => {
          isVisible = visible;
          root.dataset.visible = String(visible);
        };

        const update = (target: EventTarget | null) => {
          if (!(target instanceof Element)) return;
          isNative = target.closest(NATIVE) !== null;
          if (isNative) setVisible(false);
          else root.dataset.state = getState(target);
        };

        const onMove = (event: PointerEvent) => {
          if (event.pointerType !== 'mouse') return;
          const { clientX: x, clientY: y } = event;
          // Sistem imleci, özel imlecin konumu bilinmeden gizlenmez.
          html.dataset.customCursor = 'true';
          if (!isVisible) update(event.target);
          if (isNative) return;
          // İlk görünüşte daire ekranın köşesinden uçarak gelmez.
          moveX(x, isVisible ? undefined : x);
          moveY(y, isVisible ? undefined : y);
          if (!isVisible) setVisible(true);
        };

        const onOver = (event: PointerEvent) => {
          if (event.pointerType === 'mouse') update(event.target);
        };
        // Fare pencereden veya kaydırma çubuğuna çıkınca imleç gizlenir.
        const onOut = (event: PointerEvent) => {
          if (!event.relatedTarget) setVisible(false);
        };
        const onDown = (event: PointerEvent) => {
          if (event.pointerType === 'mouse') root.dataset.pressed = 'true';
          else setVisible(false);
        };
        const onUp = () => {
          root.dataset.pressed = 'false';
        };
        const onBlur = () => {
          onUp();
          setVisible(false);
        };

        window.addEventListener('pointermove', onMove, { passive: true });
        document.addEventListener('pointerover', onOver, { passive: true });
        document.addEventListener('pointerout', onOut, { passive: true });
        window.addEventListener('pointerdown', onDown, { passive: true });
        window.addEventListener('pointerup', onUp, { passive: true });
        window.addEventListener('pointercancel', onUp, { passive: true });
        window.addEventListener('blur', onBlur);

        return () => {
          window.removeEventListener('pointermove', onMove);
          document.removeEventListener('pointerover', onOver);
          document.removeEventListener('pointerout', onOut);
          window.removeEventListener('pointerdown', onDown);
          window.removeEventListener('pointerup', onUp);
          window.removeEventListener('pointercancel', onUp);
          window.removeEventListener('blur', onBlur);
          delete html.dataset.customCursor;
          setVisible(false);
        };
      });

      return () => mm.revert();
    },
    { scope: rootRef },
  );

  return (
    <div ref={rootRef} className={styles.cursor} data-visible="false" data-state="default" aria-hidden="true">
      <div ref={followerRef} className={styles.follower}>
        <span className={styles.circle} />
      </div>
    </div>
  );
}
