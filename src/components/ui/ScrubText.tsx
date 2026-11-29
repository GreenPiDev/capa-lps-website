import { useRef } from 'react';
import { gsap, MEDIA, SplitText, useGSAP } from '../../animations/gsap';

/** Kaydırdıkça kelime kelime aydınlanan paragraf. */
export function ScrubText({
  text,
  className,
  start = 'top 85%',
  end = 'bottom 60%',
}: {
  text: string;
  className: string;
  start?: string;
  end?: string;
}) {
  const ref = useRef<HTMLParagraphElement>(null);

  useGSAP(() => {
    gsap.matchMedia().add(MEDIA.motion, () => {
      SplitText.create(ref.current, {
        type: 'words',
        aria: 'none',
        autoSplit: true,
        onSplit: (self) =>
          gsap.fromTo(
            self.words,
            { opacity: 0.18 },
            {
              opacity: 1,
              ease: 'none',
              stagger: 0.1,
              scrollTrigger: { trigger: ref.current, start, end, scrub: true },
            },
          ),
      });
    });
  });

  return (
    <p ref={ref} className={className}>
      {text}
    </p>
  );
}
