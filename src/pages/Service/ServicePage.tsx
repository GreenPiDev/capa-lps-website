import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { gsap, MEDIA, useGSAP } from '../../animations/gsap';
import { parallaxImages, revealOnScroll, revealTitle } from '../../animations/reveal';
import { PageHero } from '../../components/layout/PageHero/PageHero';
import { Diagram, type DiagramKind } from '../../components/ui/Diagram';
import eyebrow from '../../components/ui/Eyebrow.module.css';
import { ImageViewer } from '../../components/ui/ImageViewer';
import { Picture } from '../../components/ui/Picture';
import type { ServiceId } from '../../content/navigation';
import { getServiceCopy } from '../../content/serviceCopy';
import { getService } from '../../content/services';
import type { Locale } from '../../i18n/locale';
import { AssessmentCta } from '../../sections/AssessmentCta/AssessmentCta';
import { Closing } from '../../sections/Closing/Closing';
import { OtherServices } from '../../sections/OtherServices/OtherServices';
import styles from './ServicePage.module.css';

// Madde sırasıyla eşleşen çizimler.
const DIAGRAMS: Partial<Record<ServiceId, readonly DiagramKind[]>> = {
  project: ['sphere', 'angle', 'mesh'],
  spd: ['surgeHigh', 'surgeMid', 'surgeLow'],
};

export function ServicePage({ id }: { id: ServiceId }) {
  const { t, i18n } = useTranslation();
  const rootRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const copy = getServiceCopy(i18n.language as Locale, id);
  const { banner, full } = getService(id);
  const diagrams = DIAGRAMS[id];

  useGSAP(
    () => {
      gsap.matchMedia().add(MEDIA.motion, () => {
        parallaxImages();
        const cancelTitle = revealTitle(titleRef.current!, styles.line);
        const cancelReveal = revealOnScroll();

        gsap.utils.toArray<SVGPathElement>('[data-draw]').forEach((path) => {
          gsap.fromTo(
            path,
            { strokeDasharray: 1, strokeDashoffset: 1 },
            {
              strokeDashoffset: 0,
              duration: 1.8,
              ease: 'power2.inOut',
              scrollTrigger: { trigger: path.ownerSVGElement, start: 'top 85%', once: true },
            },
          );
        });

        return () => {
          cancelTitle();
          cancelReveal();
        };
      });
    },
    { scope: rootRef },
  );

  return (
    <div ref={rootRef}>
      <PageHero eyebrow={t('nav.items.services')} title={copy.heroTitle} lead={copy.lead} />

      {banner && (
        <div className={styles.banner}>
          <Picture className={styles.bannerImage} image={banner} alt={copy.imageAlt} sizes="100vw" data-parallax-image />
        </div>
      )}

      <section className={styles.about} aria-labelledby="service-about">
        <h2 ref={titleRef} id="service-about" className={styles.title}>
          {copy.about.title}
        </h2>
        <div className={styles.prose}>
          {copy.about.paragraphs.map((paragraph) => (
            <p key={paragraph} data-reveal>
              {paragraph}
            </p>
          ))}
        </div>
      </section>

      <section className={styles.listSection} aria-labelledby="service-list">
        <h2 id="service-list" className={styles.subtitle} data-reveal>
          {copy.list.title}
        </h2>
        <ol className={styles.list} data-count={copy.list.items.length}>
          {copy.list.items.map((item, index) => (
            <li key={item.title} className={styles.card} data-reveal>
              {diagrams?.[index] ? (
                <Diagram kind={diagrams[index]} />
              ) : (
                <span className={styles.number} aria-hidden="true">
                  {String(index + 1).padStart(2, '0')}
                </span>
              )}
              <h3 className={styles.cardTitle}>{item.title}</h3>
              <p className={styles.cardText}>{item.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {id === 'risk' && <AssessmentCta />}

      {(copy.highlight || copy.outcome) && (
        <section className={styles.notes}>
          {[copy.highlight, copy.outcome].map(
            (note) =>
              note && (
                <article key={note.title} className={styles.note} data-reveal>
                  <h2 className={styles.subtitle}>{note.title}</h2>
                  <p>{note.text}</p>
                </article>
              ),
          )}
        </section>
      )}

      {full && (
        <section className={styles.visual} aria-labelledby="service-visual">
          <p id="service-visual" className={eyebrow.eyebrow}>
            {t('servicePage.visual')}
          </p>
          <div data-reveal>
            <ImageViewer image={full} alt={copy.imageAlt} />
          </div>
        </section>
      )}

      <OtherServices current={id} />
      <Closing text={copy.closing} />
    </div>
  );
}
