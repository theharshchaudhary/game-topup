import { useEffect, useState, type ComponentType } from 'react';
import { LayoutDashboard, Gamepad2, ShoppingCart, Tag, CreditCard, FileText, Settings, UserCog, LogOut, ExternalLink, TriangleAlert } from 'lucide-react';
import { api, adminToken, SIGNED_OUT_EVENT } from '@/lib/api';
import { useSettings } from '@/lib/settings-context';
import type { AdminUser } from '@/lib/types';
import { LogoMark } from '@/components/Logo';
import { LoadError, Spinner } from '@/components/feedback';
import { useLoad } from '@/lib/use-load';
import AdminLogin from './AdminLogin';
import { AdminDashboard } from './AdminDashboard';
import { AdminGames } from './AdminGames';
import { AdminOrders } from './AdminOrders';
import { AdminPromos } from './AdminPromos';
import { AdminPayments } from './AdminPayments';
import { AdminPages } from './AdminPages';
import { AdminSettings } from './AdminSettings';
import { AdminAccount } from './AdminAccount';
import { ToastProvider } from './ui';

const NAV: { key: string; label: string; icon: ComponentType<{ className?: string }> }[] = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'games', label: 'Games', icon: Gamepad2 },
  { key: 'orders', label: 'Orders', icon: ShoppingCart },
  { key: 'promos', label: 'Promo Codes', icon: Tag },
  { key: 'payments', label: 'Payments', icon: CreditCard },
  { key: 'pages', label: 'Pages', icon: FileText },
  { key: 'settings', label: 'Settings', icon: Settings },
  { key: 'account', label: 'Account', icon: UserCog },
];

export default function AdminPage({ path }: { path: string }) {
  const [signedIn, setSignedIn] = useState(adminToken.exists);

  useEffect(() => {
    const onSignedOut = () => setSignedIn(false);
    window.addEventListener(SIGNED_OUT_EVENT, onSignedOut);
    return () => window.removeEventListener(SIGNED_OUT_EVENT, onSignedOut);
  }, []);

  if (!signedIn) return <AdminLogin onSuccess={() => setSignedIn(true)} />;
  return (
    <ToastProvider>
      <AdminShell path={path} />
    </ToastProvider>
  );
}

function AdminShell({ path }: { path: string }) {
  const { siteName } = useSettings().settings.general;
  const { data, error, reload } = useLoad(api.adminMe);
  const [updated, setUpdated] = useState<AdminUser | null>(null);
  const user = updated ?? data;

  const [, , section = 'dashboard', sub] = path.split('/');
  const tab = NAV.some((n) => n.key === section) ? section : 'dashboard';

  const signOut = async () => {
    await api.adminLogout().catch(() => undefined);
    adminToken.clear();
    window.dispatchEvent(new Event(SIGNED_OUT_EVENT));
  };

  if (error) return <LoadError message={error} onRetry={reload} />;
  if (!user) return <Spinner />;

  return (
    <div className="min-h-screen bg-slate-950 flex">
      <aside className="hidden lg:flex flex-col w-60 shrink-0 border-r border-white/5 bg-slate-950 sticky top-0 h-screen">
        <div className="flex items-center gap-2.5 px-5 h-16 border-b border-white/5">
          <LogoMark />
          <div className="min-w-0">
            <p className="text-sm font-extrabold text-white leading-tight truncate">{siteName}</p>
            <p className="text-[10px] font-bold text-brand-400 uppercase tracking-wider">Admin Panel</p>
          </div>
        </div>
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Admin">
          {NAV.map((item) => (
            <a
              key={item.key}
              href={`/admin/${item.key}`}
              aria-current={tab === item.key ? 'page' : undefined}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors border ${
                tab === item.key ? 'bg-brand-500/15 text-brand-300 border-brand-500/25' : 'text-slate-400 hover:text-white hover:bg-white/5 border-transparent'
              }`}
            >
              <item.icon className="w-4 h-4" />
              {item.label}
            </a>
          ))}
        </nav>
        <div className="px-3 py-4 border-t border-white/5 space-y-1">
          <a href="/" className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-slate-400 hover:text-white hover:bg-white/5 transition-colors">
            <ExternalLink className="w-4 h-4" />
            View Store
          </a>
          <button onClick={signOut} className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-slate-400 hover:text-rose-300 hover:bg-rose-500/10 transition-colors">
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        <div className="lg:hidden sticky top-0 z-30 bg-slate-950/90 backdrop-blur border-b border-white/5">
          <div className="flex items-center justify-between px-4 h-14">
            <a href="/" className="text-sm font-extrabold text-white truncate">{siteName} <span className="text-brand-400">Admin</span></a>
            <button onClick={signOut} className="text-xs font-semibold text-slate-400 hover:text-rose-300">Sign out</button>
          </div>
          <nav className="flex gap-1 px-3 pb-2 overflow-x-auto" aria-label="Admin">
            {NAV.map((item) => (
              <a
                key={item.key}
                href={`/admin/${item.key}`}
                aria-current={tab === item.key ? 'page' : undefined}
                className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                  tab === item.key ? 'bg-brand-400 text-brand-950' : 'bg-slate-900 text-slate-400 border border-white/10'
                }`}
              >
                {item.label}
              </a>
            ))}
          </nav>
        </div>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {user.usesDemoPassword && (
            <a href="/admin/account" className="mb-6 flex items-center gap-3 bg-amber-500/10 border border-amber-500/30 rounded-xl px-4 py-3 text-sm text-amber-200 hover:bg-amber-500/15">
              <TriangleAlert className="w-5 h-5 shrink-0" />
              You are still using the demo password, which is public. Change it before you go live.
            </a>
          )}
          {tab === 'dashboard' && <AdminDashboard />}
          {tab === 'games' && <AdminGames />}
          {tab === 'orders' && <AdminOrders />}
          {tab === 'promos' && <AdminPromos />}
          {tab === 'payments' && <AdminPayments />}
          {tab === 'pages' && <AdminPages />}
          {tab === 'settings' && <AdminSettings group={sub} />}
          {tab === 'account' && <AdminAccount user={user} onUpdate={setUpdated} />}
        </main>
      </div>
    </div>
  );
}
