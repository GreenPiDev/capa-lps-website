import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { addCurrent, PROCESS_HORIZONTAL, scrubCurrent } from '../../animations/current';
import { gsap, MEDIA, ScrollTrigger, useGSAP } from '../../animations/gsap';
import { revealOnScroll } from '../../animations/reveal';
import { CurrentRail } from '../../components/ui/CurrentRail';
import { Picture } from '../../components/ui/Picture';
import { PROCESS_STEPS } from '../../content/services';
import styles from './Process.module.css';

/**
 * Süreç adımları: geniş ekranda sayfa sabitlenip yatay akar, mobilde dikey zaman çizelgesidir.
 * `linked`: iletken üstteki bölümden devam eder (ana sayfa). Aksi hâlde adımlarla birlikte başlar.
 */
export function Process({ linked = false }: { linked?: boolean }) {
  const { t } = useTranslation();
  const rootRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add(
        // Yatay moda yalnızca yeterince geniş ve yüksek ekranlarda geçilir. Aksi hâlde adımlar alt alta durur.
        { horizontal: `${PROCESS_HORIZONTAL} and ${MEDIA.motion}`, motion: MEDIA.motion },
        (context) => {
          const { horizontal, motion } = context.conditions as Record<'horizontal' | 'motion', boolean>;
          if (!motion) return;

          const root = rootRef.current!;
          const q = gsap.utils.selector(root);
          const [pin] = q('[data-pin]');
          const [viewport] = q('[data-viewport]');
          const [track] = q('[data-track]');
          const [entry, line] = q('[data-axis]');
          const steps: HTMLElement[] = q('[data-step]');
          root.dataset.live = 'true';

          // Üstten gelen iletken, sabitlenen alanın içine iner.
          const arrive = gsap.timeline({
            scrollTrigger: {
              trigger: root,
              start: 'top 70%',
              end: horizontal ? 'top top' : 'bottom 70%',
              scrub: true,
            },
          });
          const cancelEntry = addCurrent(arrive, entry);

          const reset = () => {
            cancelEntry();
            delete root.dataset.live;
            steps.forEach((step) => step.removeAttribute('data-lit'));
          };

          if (!horizontal) {
            // Akımın ucu bir adımın bağlantı noktasına varınca nokta yanar.
            steps.forEach((step) => {
              ScrollTrigger.create({
                trigger: step,
                start: 'top+=38 70%',
                onEnter: () => step.setAttribute('data-lit', ''),
                onLeaveBack: () => step.removeAttribute('data-lit'),
              });
            });
            const cancelReveal = revealOnScroll();
            return () => {
              cancelReveal();
              reset();
            };
          }

          root.dataset.horizontal = 'true';
          // Ölçü `viewport` üzerinden alınır: `.window` bazı sayfalarda `display: contents` olduğu için genişliği 0'dır.
          const distance = () => Math.max(0, track.scrollWidth - viewport.clientWidth);

          // Dikey iletken, yatay iletkenin yüksekliğinde biter.
          const observer = new ResizeObserver(() => {
            const lineTop = viewport.offsetTop + line.offsetTop;
            root.style.setProperty('--entry-height', `${lineTop + 2}px`);
            root.style.setProperty('--exit-top', `${lineTop}px`);
          });
          observer.observe(pin);
          observer.observe(viewport);

          // Yatay akımın ucu, kayan adımın ortasını geçince o adımın noktası yanar.
          const light = (progress: number) => {
            const head = line.offsetLeft + line.offsetWidth * progress;
            const shift = distance() * progress;
            steps.forEach((step) => {
              const center = step.offsetLeft + step.offsetWidth / 2 - shift;
              step.toggleAttribute('data-lit', progress > 0 && center <= head);
            });
          };

          const flow = gsap.timeline({
            scrollTrigger: {
              trigger: pin,
              start: 'top top',
              end: () => `+=${distance()}`,
              pin: true,
              scrub: true,
              invalidateOnRefresh: true,
              // Sabitlenen alan sayfayı uzattığı için sonraki tetikleyicilerden önce hesaplanır.
              refreshPriority: 1,
              onUpdate: (self) => light(self.progress),
              onRefresh: (self) => light(self.progress),
            },
          });
          const cancelLine = addCurrent(flow, line, { keepHead: !linked });
          flow.to(track, { x: () => -distance(), ease: 'none', duration: 1 }, 0);

          // Sabitleme bitince akım sağ kenardan alttaki bölüme iner.
          const [exit] = q('[data-current="exit"]');
          const cancelExit = exit && scrubCurrent(exit, { trigger: root, start: 'bottom bottom' });

          return () => {
            cancelExit?.();
            observer.disconnect();
            cancelLine();
            reset();
            root.style.removeProperty('--entry-height');
            root.style.removeProperty('--exit-top');
            delete root.dataset.horizontal;
          };
        },
      );
    },
    { scope: rootRef, dependencies: [linked] },
  );

  return (
    <section ref={rootRef} className={styles.process} aria-labelledby="process-title" data-linked={linked || undefined}>
      <div className={styles.pin} data-pin>
        {linked && <CurrentRail axis="down" className={styles.entry} />}
        <header className={styles.head}>
          <h2 id="process-title" className={styles.title}>
            {t('home.process.title')}
          </h2>
        </header>

        <div className={styles.viewport} data-viewport>
          {!linked && <CurrentRail axis="down" className={styles.entry} />}
          <div className={styles.window}>
            <ol className={styles.track} data-track>
              {PROCESS_STEPS.map(({ id, image }, index) => (
                <li key={id} className={styles.step} data-step data-reveal>
                  <span className={styles.node} aria-hidden="true" />
                  <div className={styles.frame}>
                    <Picture
                      className={styles.image}
                      image={image}
                      alt=""
                      sizes="(min-width: 900px) 720px, 100vw"
                    />
                  </div>
                  <div className={styles.body}>
                    <span className={styles.number} aria-hidden="true">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <div>
                      <h3 className={styles.stepTitle}>{t(`home.process.steps.${id}.title`)}</h3>
                      <p className={styles.stepText}>{t(`home.process.steps.${id}.text`)}</p>
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <CurrentRail axis="right" className={styles.line} />
        </div>
        {linked && <CurrentRail axis="down" className={styles.exit} name="exit" />}
      </div>
    </section>
  );
}
