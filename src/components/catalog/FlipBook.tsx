import {
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { useTranslation } from 'react-i18next';
import { gsap, MEDIA, MOTION, ScrollTrigger, useGSAP } from '../../animations/gsap';
import { onPageReveal } from '../../animations/pageGate';
import type { Catalog } from '../../content/catalog';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { Button } from '../ui/Button';
import styles from './FlipBook.module.css';
import { PageImage } from './PageImage';
import { PageZoom } from './PageZoom';
import { facesOf, nextStart, previousStart, viewStart } from './spread';

// `FlipBook.module.css` içindeki kırılımla aynıdır.
const SPREAD_QUERY = '(min-width: 900px)';
const WIDE_QUERY = '(min-width: 1200px)';
// Açık kitapta yanlara geçen panel ile kitap arasındaki boşluk (px).
const SIDE_GAP = 32;
const PAGE_SIZES = '(min-width: 900px) 50vw, 100vw';

// Sürükleme sayfa çevirmeye bu mesafeden sonra döner (px).
const DRAG_START = 10;
// Bırakıldığında çevirme bu oranı geçtiyse tamamlanır.
const DRAG_COMMIT = 0.18;

interface Turn {
  id: number;
  from: number;
  to: number;
  direction: 1 | -1;
}

interface Drag {
  x: number;
  y: number;
  active: boolean;
  direction: 1 | -1;
  progress: number;
}

interface FlipBookProps {
  catalog: Catalog;
  // Kapalı kitapta ikisi de kapağın yanında durur. Kitap açılınca çok geniş ekranda biri sola, diğeri sağa,
  // daha dar ekranda ikisi birden kitabın altına kayar.
  heading: ReactNode;
  actions: ReactNode;
}

export function FlipBook({ catalog, heading, actions }: FlipBookProps) {
  const { t } = useTranslation();
  const { pageCount, sections } = catalog;
  const isSpread = useMediaQuery(SPREAD_QUERY);
  const isWide = useMediaQuery(WIDE_QUERY);
  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLDivElement>(null);
  const actionsRef = useRef<HTMLDivElement>(null);
  const panelPlacesRef = useRef<{ isOpen: boolean; places: { left: number; top: number }[] } | null>(null);
  const wideOpenRef = useRef(false);
  const leafRef = useRef<HTMLDivElement>(null);
  const tweenRef = useRef<gsap.core.Tween | null>(null);
  const dragRef = useRef<Drag | null>(null);
  const turnIdRef = useRef(0);

  const [page, setPage] = useState(1);
  const [turn, setTurn] = useState<Turn | null>(null);
  const [previousSpread, setPreviousSpread] = useState(isSpread);

  // Düzen değişince yarım kalan çevirme iptal edilir.
  if (isSpread !== previousSpread) {
    setPreviousSpread(isSpread);
    setTurn(null);
  }

  const start = viewStart(turn ? turn.to : page, isSpread, pageCount);
  const faces = facesOf(start, isSpread, pageCount);

  const isOpen = start !== 1;

  // Giriş: tanıtım yukarıdan iner, kitap alttan yükselir.
  useGSAP(
    () => {
      gsap.matchMedia().add(MEDIA.motion, () => {
        const timeline = gsap
          .timeline({ defaults: { duration: MOTION.slow, ease: MOTION.ease }, paused: true })
          .from('[data-intro] > *', { y: -64, autoAlpha: 0, stagger: MOTION.stagger }, 0.15)
          .from('[data-enter]', { y: 80, autoAlpha: 0, stagger: MOTION.stagger }, 0);
        return onPageReveal(() => timeline.play());
      });
    },
    { scope: rootRef },
  );

  // Çok geniş ekran: paneller yerleşimde hep kapağın yanında kalır, açılınca yalnızca dönüşümle (kaydırıp
  // sığacak kadar küçülterek) kitabın iki yanına taşınır. Metin yeniden dizilmediği için boyut sıçraması olmaz.
  useLayoutEffect(() => {
    const root = rootRef.current;
    const stage = stageRef.current;
    const heading = headingRef.current;
    const actions = actionsRef.current;
    if (!isWide || !root || !stage || !heading || !actions) return;

    const place = (animate: boolean) => {
      const sideSpace = (root.offsetWidth - stage.offsetWidth) / 2 - SIDE_GAP;

      [heading, actions].forEach((panel, index) => {
        let target = { x: 0, y: 0, scale: 1 };
        if (isOpen) {
          const contentWidth = panel.offsetWidth - parseFloat(getComputedStyle(panel).paddingInlineEnd);
          const scale = Math.min(1, sideSpace / contentWidth);
          const left =
            panel === heading
              ? stage.offsetLeft - SIDE_GAP - contentWidth * scale
              : stage.offsetLeft + stage.offsetWidth + SIDE_GAP;
          const top = stage.offsetTop + (stage.offsetHeight - panel.offsetHeight * scale) / 2;
          target = { x: left - panel.offsetLeft, y: top - panel.offsetTop, scale };
        }

        gsap.to(panel, {
          ...target,
          transformOrigin: '0 0',
          duration: animate ? 1 : 0,
          delay: animate ? index * 0.06 : 0,
          ease: 'expo.inOut',
          overwrite: true,
        });
      });
    };

    const changed = wideOpenRef.current !== isOpen;
    wideOpenRef.current = isOpen;
    place(changed && !window.matchMedia(MEDIA.reduced).matches);

    const handleResize = () => place(false);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [isOpen, isWide]);

  // Daha dar düzene geçilince dönüşümler temizlenir.
  useLayoutEffect(() => {
    if (!isWide) return;
    const panels = [headingRef.current, actionsRef.current];
    return () => {
      gsap.killTweensOf(panels);
      gsap.set(panels, { clearProps: 'transform,transformOrigin' });
    };
  }, [isWide]);

  // Orta genişlik: kitap açılınca paneller aynı genişlikle kitabın altına iner. Her çizimde eski konum saklanır.
  useLayoutEffect(() => {
    const panels = [headingRef.current, actionsRef.current].filter((panel) => panel !== null);
    const places = panels.map((panel) => ({ left: panel.offsetLeft, top: panel.offsetTop }));
    const previous = panelPlacesRef.current;
    panelPlacesRef.current = { isOpen, places };
    if (!previous || previous.isOpen === isOpen || !isSpread || isWide) return;
    // Sayfa yüksekliği değiştiği için aşağıdaki kaydırma tetikleyicileri yeniden hesaplanır.
    ScrollTrigger.refresh();
    if (window.matchMedia(MEDIA.reduced).matches) return;

    panels.forEach((panel, index) => {
      // Yarıda kalan kayma varsa görünen konumdan devam edilir.
      const x = Number(gsap.getProperty(panel, 'x'));
      const y = Number(gsap.getProperty(panel, 'y'));
      gsap.fromTo(
        panel,
        { x: previous.places[index].left - places[index].left + x, y: previous.places[index].top - places[index].top + y },
        { x: 0, y: 0, duration: 1, delay: index * 0.06, ease: 'expo.inOut', overwrite: true },
      );
    });
  });

  /** Hedef görünüme geçer; `animate` kapalıysa veya hareket azaltılmışsa sayfa doğrudan değişir. */
  const go = (target: number, from: number, animate = true) => {
    const to = viewStart(target, isSpread, pageCount);
    if (to === from) return;
    setPage(from);
    if (!animate || window.matchMedia(MEDIA.reduced).matches) {
      setTurn(null);
      setPage(to);
      return;
    }
    tweenRef.current = null;
    turnIdRef.current += 1;
    setTurn({ id: turnIdRef.current, from, to, direction: to > from ? 1 : -1 });
  };

  // Süren bir çevirme varken gelen istek, o çevirmenin hedefinden devam eder.
  const step = (direction: 1 | -1) => {
    const target = (direction === 1 ? nextStart : previousStart)(start, isSpread, pageCount);
    if (target !== null) go(target, start);
  };

  useGSAP(
    () => {
      const leaf = leafRef.current;
      if (!turn || !leaf) return;

      const forward = turn.direction === 1;
      // Tek sayfada yaprak sola dönerek çıkar; geri giderken aynı yoldan geri gelir.
      const [fromAngle, toAngle] = isSpread
        ? [0, forward ? -180 : 180]
        : forward
          ? [0, -110]
          : [-110, 0];

      const tween = gsap.fromTo(
        leaf,
        { rotationY: fromAngle, '--shade': 0 },
        {
          rotationY: toAngle,
          '--shade': 1,
          duration: isSpread ? 0.9 : 0.65,
          ease: 'power2.inOut',
          paused: true,
          onComplete: () => {
            setPage(turn.to);
            setTurn(null);
          },
          onReverseComplete: () => setTurn(null),
        },
      );
      tweenRef.current = tween;

      const drag = dragRef.current;
      if (drag?.active) tween.progress(drag.progress);
      else tween.play();
    },
    { dependencies: [turn?.id], revertOnUpdate: true },
  );

  // Komşu görünümlerin görselleri önceden indirilir, çevirirken boş sayfa görünmez.
  useEffect(() => {
    [previousStart(start, isSpread), nextStart(start, isSpread, pageCount)].forEach((neighbour) => {
      if (neighbour === null) return;
      Object.values(facesOf(neighbour, isSpread, pageCount)).forEach((number: number | null) => {
        if (number === null) return;
        const image = new Image();
        const source = catalog.pageImage(number);
        image.sizes = PAGE_SIZES;
        image.srcset = source.srcSet;
        image.src = source.src;
      });
    });
  }, [start, isSpread, pageCount, catalog]);

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (!event.isPrimary || event.button !== 0) return;
    dragRef.current = { x: event.clientX, y: event.clientY, active: false, direction: 1, progress: 0 };
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const dx = event.clientX - drag.x;

    if (!drag.active) {
      if (Math.abs(dx) < DRAG_START || Math.abs(dx) < Math.abs(event.clientY - drag.y)) return;
      const current = turn ? turn.to : viewStart(page, isSpread, pageCount);
      const direction = dx < 0 ? 1 : -1;
      const target = (direction === 1 ? nextStart : previousStart)(current, isSpread, pageCount);
      if (target === null) return;
      drag.active = true;
      drag.direction = direction;
      event.currentTarget.setPointerCapture(event.pointerId);
      go(target, current);
      return;
    }

    const width = event.currentTarget.offsetWidth * (isSpread ? 0.7 : 0.85);
    // Uçlar dışarıda bırakılır: tam 0 veya 1'de tamamlanma olayı tetiklenmez.
    drag.progress = gsap.utils.clamp(0.001, 0.999, (-dx * drag.direction) / width);
    tweenRef.current?.progress(drag.progress);
  };

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    dragRef.current = null;
    if (!drag) return;

    if (drag.active) {
      if (drag.progress > DRAG_COMMIT) tweenRef.current?.play();
      else tweenRef.current?.reverse();
      return;
    }

    // Sürüklemeden dokunma: sağ yarı ileri, sol yarı geri.
    if (Math.abs(event.clientY - drag.y) > DRAG_START) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    step(event.clientX > bounds.left + bounds.width / 2 ? 1 : -1);
  };

  // Dikey kaydırma başlayınca tarayıcı dokunuşu devralır.
  const handlePointerCancel = () => {
    if (dragRef.current?.active) tweenRef.current?.reverse();
    dragRef.current = null;
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const actions: Record<string, () => void> = {
      ArrowRight: () => step(1),
      ArrowLeft: () => step(-1),
      Home: () => go(1, start, false),
      End: () => go(pageCount, start, false),
    };
    const action = actions[event.key];
    if (!action) return;
    event.preventDefault();
    action();
  };

  // Geniş ekranda iki sayfa birlikte göründüğü için sürgünün tek adımı bir sonraki görünüme geçirir.
  const handleSlider = (target: number) => {
    if (viewStart(target, isSpread, pageCount) === start && target !== visible[0]) step(target > visible[0] ? 1 : -1);
    else go(target, start, false);
  };

  // Çevirme sırasında alttaki sayfalar ve dönen yaprağın iki yüzü.
  const fromFaces = turn ? facesOf(turn.from, isSpread, pageCount) : null;
  let under = faces;
  let front: number | null = null;
  let back: number | null = null;

  if (turn && fromFaces) {
    const forward = turn.direction === 1;
    if (isSpread) {
      under = forward
        ? { left: fromFaces.left, right: faces.right }
        : { left: faces.left, right: fromFaces.right };
      front = forward ? fromFaces.right : fromFaces.left;
      back = forward ? faces.left : faces.right;
    } else {
      under = forward ? faces : fromFaces;
      front = forward ? fromFaces.right : faces.right;
    }
  }

  const visible = [faces.left, faces.right].filter((number): number is number => number !== null);
  const label = visible.join('–');
  const activeSection = [...sections].reverse().find((section) => section.start <= Math.max(...visible));

  const renderFace = (number: number | null) =>
    number === null ? null : <PageImage key={number} catalog={catalog} page={number} sizes={PAGE_SIZES} />;

  return (
    <div
      ref={rootRef}
      className={styles.viewer}
      data-open={isOpen}
      style={{ '--page-ratio': catalog.pageSize.width / catalog.pageSize.height } as CSSProperties}
    >
      <div ref={headingRef} className={`${styles.panel} ${styles.heading}`}>
        <div data-intro>{heading}</div>
      </div>

      <div ref={actionsRef} className={`${styles.panel} ${styles.actions}`}>
        <div data-intro>
          {actions}
          <p id="catalog-hint" className={styles.hint}>
            {t('catalog.hint')}
          </p>
        </div>
      </div>

      <div ref={stageRef} className={styles.stage} data-enter>
        <div
          className={styles.book}
          data-cursor="drag"
          data-spread={isSpread}
          tabIndex={0}
          role="group"
          aria-label={t('catalog.viewerLabel')}
          aria-describedby="catalog-hint"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerCancel}
          onKeyDown={handleKeyDown}
        >
          {isSpread && (
            <div className={styles.slot} data-empty={under.left === null}>
              {renderFace(under.left)}
            </div>
          )}
          <div className={styles.slot} data-empty={under.right === null}>
            {renderFace(under.right)}
          </div>

          {turn && (
            <div
              key={turn.id}
              ref={leafRef}
              className={styles.leaf}
              data-side={isSpread && turn.direction === -1 ? 'left' : 'right'}
              aria-hidden="true"
            >
              <div className={styles.face}>{renderFace(front)}</div>
              <div className={`${styles.face} ${styles.backFace}`}>{renderFace(back)}</div>
            </div>
          )}
        </div>
      </div>

      <div className={styles.controls} data-enter>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => step(-1)}
          disabled={previousStart(start, isSpread) === null}
          aria-label={t('catalog.previous')}
        >
          <span aria-hidden="true">←</span>
        </Button>

        <div className={styles.position}>
          <input
            className={styles.slider}
            type="range"
            min={1}
            max={pageCount}
            value={visible[0]}
            onChange={(event) => handleSlider(Number(event.target.value))}
            aria-label={t('catalog.sliderLabel')}
          />
          <p aria-live="polite">{t('catalog.position', { page: label, total: pageCount })}</p>
        </div>

        <Button
          variant="ghost"
          size="icon"
          onClick={() => step(1)}
          disabled={nextStart(start, isSpread, pageCount) === null}
          aria-label={t('catalog.next')}
        >
          <span aria-hidden="true">→</span>
        </Button>

        <div className={styles.zoom}>
          <PageZoom catalog={catalog} page={visible[0]} onPageChange={(target) => go(target, start, false)} />
        </div>
      </div>

      {sections.length > 0 && (
        <ul className={styles.sections} aria-label={t('catalog.sectionsLabel')} data-enter>
          {sections.map((section) => (
            <li key={section.label}>
              <Button
                variant={activeSection?.label === section.label ? 'primary' : 'ghost'}
                size="sm"
                aria-current={activeSection?.label === section.label ? 'true' : undefined}
                onClick={() => go(section.start, start)}
              >
                {t(section.label)}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
