import { useEffect, useState } from 'react';
import { CartProvider } from '@/lib/cart-context';
import { Header, Footer } from '@/components/layout';
import { CartDrawer } from '@/components/CartDrawer';
import LandingPage from '@/pages/LandingPage';
import GamesPage from '@/pages/GamesPage';
import GameDetailPage from '@/pages/GameDetailPage';
import CheckoutPage from '@/pages/CheckoutPage';
import TrackOrderPage from '@/pages/TrackOrderPage';
import AdminPage from '@/components/admin/AdminPage';

function useHashRoute(): string {
  const [hash, setHash] = useState(window.location.hash || '#/');
  useEffect(() => {
    const onChange = () => setHash(window.location.hash || '#/');
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return hash;
}

function RouteRenderer({ route }: { route: string }) {
  if (route.startsWith('#/admin')) return <AdminPage />;

  const gameMatch = route.match(/^#\/game\/([\w-]+)/);
  if (gameMatch) return <GameDetailPage slug={gameMatch[1]} />;

  const orderMatch = route.match(/^#\/order\/([\w-]+)/);
  if (orderMatch) return <TrackOrderPage reference={orderMatch[1]} />;

  switch (route) {
    case '#/games':
      return <GamesPage />;
    case '#/checkout':
      return <CheckoutPage />;
    case '#/track':
      return <TrackOrderPage />;
    default:
      return <LandingPage />;
  }
}

function App() {
  const route = useHashRoute();
  const isAdmin = route.startsWith('#/admin');

  return (
    <CartProvider>
      {isAdmin ? (
        <AdminPage />
      ) : (
        <div className="min-h-screen bg-slate-950 flex flex-col">
          <Header />
          <main className="flex-1">
            <RouteRenderer route={route} />
          </main>
          <Footer />
          <CartDrawer />
        </div>
      )}
    </CartProvider>
  );
}

export default App;
