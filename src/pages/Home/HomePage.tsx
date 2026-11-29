import { AssessmentCta } from '../../sections/AssessmentCta/AssessmentCta';
import { Catalog } from '../../sections/Catalog/Catalog';
import { Closing } from '../../sections/Closing/Closing';
import { Hero } from '../../sections/Hero/Hero';
import { Intro } from '../../sections/Intro/Intro';
import { Process } from '../../sections/Process/Process';
import { Services } from '../../sections/Services/Services';

// Sıra önemlidir: kaydırma tetikleyicileri sayfadaki sırayla kurulur.
export function HomePage() {
  return (
    <>
      <Hero />
      <Intro />
      <Process />
      <Services />
      <AssessmentCta />
      <Catalog />
      <Closing />
    </>
  );
}
