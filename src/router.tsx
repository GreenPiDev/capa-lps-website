import { createBrowserRouter, type RouteObject } from 'react-router';
import { RootLayout } from './components/layout/RootLayout';
import { isServiceId, ROUTE_KEYS, type RouteKey, ROUTES } from './content/navigation';
import { LOCALES } from './i18n/locale';
import { AboutPage } from './pages/About/AboutPage';
import { ContactPage } from './pages/Contact/ContactPage';
import { HomePage } from './pages/Home/HomePage';
import { NotFoundPage } from './pages/NotFound/NotFoundPage';
import { ProductsPage } from './pages/Products/ProductsPage';
import { ServicePage } from './pages/Service/ServicePage';
import { ServicesPage } from './pages/Services/ServicesPage';

// Her sayfanın `key` değeri farklıdır, böylece sayfa değişince animasyonlar baştan kurulur.
function pageFor(key: RouteKey): RouteObject['element'] {
  if (isServiceId(key)) return <ServicePage key={key} id={key} />;

  const pages = {
    home: <HomePage key="home" />,
    about: <AboutPage key="about" />,
    services: <ServicesPage key="services" />,
    products: <ProductsPage key="products" />,
    contact: <ContactPage key="contact" />,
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
