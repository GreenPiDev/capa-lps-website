import { createBrowserRouter, type RouteObject } from 'react-router';
import { RootLayout } from './components/layout/RootLayout';
import { isProductKey, isServiceId, ROUTE_KEYS, type RouteKey, ROUTES } from './content/navigation';
import { LOCALES } from './i18n/locale';
import { AboutPage } from './pages/About/AboutPage';
import { AssessmentPage } from './pages/Assessment/AssessmentPage';
import { ContactPage } from './pages/Contact/ContactPage';
import { HomePage } from './pages/Home/HomePage';
import { NotFoundPage } from './pages/NotFound/NotFoundPage';
import { PrivacyPage } from './pages/Privacy/PrivacyPage';
import { ProductsPage } from './pages/Products/ProductsPage';
import { ServicePage } from './pages/Service/ServicePage';
import { ServicesPage } from './pages/Services/ServicesPage';
import { UnderConstructionPage } from './pages/UnderConstruction/UnderConstructionPage';

// Her sayfanın `key` değeri farklıdır, böylece sayfa değişince animasyonlar baştan kurulur.
function pageFor(key: RouteKey): RouteObject['element'] {
  if (isServiceId(key)) return <ServicePage key={key} id={key} />;

  // Sekmeler aynı `key` değerini paylaşır; sekme değişince sayfa yeniden kurulmaz, odak sekmede kalır.
  if (isProductKey(key)) return <ProductsPage key="products" tab={key} />;

  const pages = {
    home: <HomePage key="home" />,
    about: <AboutPage key="about" />,
    services: <ServicesPage key="services" />,
    blog: <UnderConstructionPage key="blog" id="blog" />,
    contact: <ContactPage key="contact" />,
    assessment: <AssessmentPage key="assessment" />,
    privacy: <PrivacyPage key="privacy" />,
  };
  return pages[key];
}

export const router = createBrowserRouter([
  {
    element: <RootLayout />,
    children: [
      ...ROUTE_KEYS.flatMap((key) =>
        LOCALES.map((locale) => ({ path: ROUTES[key][locale], element: pageFor(key) })),
      ),
      { path: '*', element: <NotFoundPage key="notFound" /> },
    ],
  },
]);
