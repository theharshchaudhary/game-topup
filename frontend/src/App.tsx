import { lazy, Suspense } from 'react';
import { CartProvider } from '@/lib/cart-context';
import { SettingsProvider } from '@/lib/settings-context';
import { useLinkNavigation, usePath } from '@/lib/router';
import { useSeo } from '@/lib/seo';
import { Header, Footer } from '@/components/layout';
import { CartDrawer } from '@/components/CartDrawer';
import { Spinner } from '@/components/feedback';
import LandingPage from '@/pages/LandingPage';
import GamesPage from '@/pages/GamesPage';
import GameDetailPage from '@/pages/GameDetailPage';
import CheckoutPage from '@/pages/CheckoutPage';
import TrackOrderPage from '@/pages/TrackOrderPage';
import ContentPage from '@/pages/ContentPage';
import NotFoundPage from '@/pages/NotFoundPage';

// Shoppers never download the admin panel.
const AdminPage = lazy(() => import('@/components/admin/AdminPage'));

function StoreRoute({ path }: { path: string }) {
  const [, section, id] = path.match(/^\/(game|order|page)\/([\w-]+)$/) ?? [];
  if (section === 'game') return <GameDetailPage key={id} slug={id} />;
  if (section === 'order') return <TrackOrderPage key={id} reference={id} />;
  if (section === 'page') return <ContentPage key={id} slug={id} />;

  switch (path) {
    case '/':
      return <LandingPage />;
    case '/games':
      return <GamesPage />;
    case '/checkout':
      return <CheckoutPage />;
    case '/track':
      return <TrackOrderPage />;
    default:
      return <NotFoundPage />;
  }
}

export default function App() {
  const path = usePath();
  useLinkNavigation();
  useSeo(path);

  return (
    <SettingsProvider>
      <CartProvider>
        {/^\/admin(\/|$)/.test(path) ? (
          <Suspense fallback={<Spinner />}>
            <AdminPage path={path} />
          </Suspense>
        ) : (
          <div className="min-h-screen bg-slate-950 flex flex-col">
            <Header />
            <main className="flex-1">
              <StoreRoute path={path} />
            </main>
            <Footer />
            <CartDrawer />
          </div>
        )}
      </CartProvider>
    </SettingsProvider>
  );
}
