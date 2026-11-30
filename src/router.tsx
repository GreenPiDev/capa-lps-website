import { createBrowserRouter, Navigate, type RouteObject } from 'react-router';
import { RootLayout } from './components/layout/RootLayout';
import { ADMIN_BLOG_PATH, ADMIN_STATS_PATH } from './content/adminNavigation';
import {
  ADMIN_PATH,
  getPostPath,
  isProductKey,
  isServiceId,
  ROUTE_KEYS,
  type RouteKey,
  ROUTES,
} from './content/navigation';
import { LOCALES } from './i18n/locale';
import { AboutPage } from './pages/About/AboutPage';
import { AssessmentPage } from './pages/Assessment/AssessmentPage';
import { BlogPage } from './pages/Blog/BlogPage';
import { PostRoute } from './pages/Blog/PostPage';
import { ContactPage } from './pages/Contact/ContactPage';
import { HomePage } from './pages/Home/HomePage';
import { NotFoundPage } from './pages/NotFound/NotFoundPage';
import { PrivacyPage } from './pages/Privacy/PrivacyPage';
import { ProductsPage } from './pages/Products/ProductsPage';
import { ServicePage } from './pages/Service/ServicePage';
import { ServicesPage } from './pages/Services/ServicesPage';

// Her sayfanın `key` değeri farklıdır, böylece sayfa değişince animasyonlar baştan kurulur.
function pageFor(key: RouteKey): RouteObject['element'] {
  if (isServiceId(key)) return <ServicePage key={key} id={key} />;

  // Sekmeler aynı `key` değerini paylaşır; sekme değişince sayfa yeniden kurulmaz, odak sekmede kalır.
  if (isProductKey(key)) return <ProductsPage key="products" tab={key} />;

  const pages = {
    home: <HomePage key="home" />,
    about: <AboutPage key="about" />,
    services: <ServicesPage key="services" />,
    blog: <BlogPage key="blog" />,
    contact: <ContactPage key="contact" />,
    assessment: <AssessmentPage key="assessment" />,
    privacy: <PrivacyPage key="privacy" />,
  };
  return pages[key];
}

// Yönetim paneli sitenin paketine girmez, yalnızca panel adresi açılınca yüklenir.
async function loadAdminRoot() {
  const { AdminRoot } = await import('./pages/Admin/AdminRoot');
  return { Component: AdminRoot };
}

async function loadAdminOverviewPage() {
  const { AdminOverviewPage } = await import('./pages/Admin/AdminOverviewPage');
  return { Component: AdminOverviewPage };
}

async function loadAdminBlogPage() {
  const { AdminBlogPage } = await import('./pages/Admin/AdminBlogPage');
  return { Component: AdminBlogPage };
}

async function loadAdminStatsPage() {
  const { AdminStatsPage } = await import('./pages/Admin/AdminStatsPage');
  return { Component: AdminStatsPage };
}

// Panelin sayfaları. Menüsü `src/content/adminNavigation.ts` içindedir.
const adminRoutes: RouteObject[] = [
  { index: true, lazy: loadAdminOverviewPage },
  { path: ADMIN_STATS_PATH.slice(ADMIN_PATH.length + 1), lazy: loadAdminStatsPage },
  { path: ADMIN_BLOG_PATH.slice(ADMIN_PATH.length + 1), lazy: loadAdminBlogPage },
  { path: '*', element: <Navigate to={ADMIN_PATH} replace /> },
];

export const router = createBrowserRouter([
  {
    element: <RootLayout />,
    children: [
      ...ROUTE_KEYS.flatMap((key) =>
        LOCALES.map((locale) => ({ path: ROUTES[key][locale], element: pageFor(key) })),
      ),
      ...LOCALES.map((locale) => ({ path: getPostPath(':slug', locale), element: <PostRoute /> })),
      { path: '*', element: <NotFoundPage key="notFound" /> },
    ],
  },
  // Sitenin düzeninin (header, perde, yumuşak kaydırma) dışındadır; sitede bağlantısı yoktur.
  // Boş `hydrateFallbackElement`: parça inene kadar html zemini görünür.
  { path: ADMIN_PATH, lazy: loadAdminRoot, hydrateFallbackElement: <></>, children: adminRoutes },
]);
