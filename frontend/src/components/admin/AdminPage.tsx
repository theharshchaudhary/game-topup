import { useEffect, useState } from 'react';
import AdminLogin from './AdminLogin';
import { AdminDashboard } from './AdminDashboard';
import { AdminGames } from './AdminGames';
import { AdminOrders } from './AdminOrders';
import { AdminPromos, AdminPayments } from './AdminSettings';
import { LayoutDashboard, Gamepad2, ShoppingCart, Tag, CreditCard, LogOut, Zap, ExternalLink } from 'lucide-react';

const AUTH_KEY = 'topup_admin_auth';

type Tab = 'dashboard' | 'games' | 'orders' | 'promos' | 'payments';

const NAV: { key: Tab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'games', label: 'Games', icon: Gamepad2 },
  { key: 'orders', label: 'Orders', icon: ShoppingCart },
  { key: 'promos', label: 'Promo Codes', icon: Tag },
  { key: 'payments', label: 'Payments', icon: CreditCard },
];

export default function AdminPage() {
  const [authed, setAuthed] = useState<boolean>(() => sessionStorage.getItem(AUTH_KEY) === '1');
  const [tab, setTab] = useState<Tab>('dashboard');

  useEffect(() => {
    const hash = window.location.hash;
    const match = hash.match(/#\/admin\/(\w+)/);
    if (match && NAV.some((n) => n.key === match[1])) setTab(match[1] as Tab);
  }, []);

  const navigate = (t: Tab) => {
    setTab(t);
    window.location.hash = `#/admin/${t}`;
  };

  if (!authed) {
    return <AdminLogin onSuccess={() => { sessionStorage.setItem(AUTH_KEY, '1'); setAuthed(true); }} />;
  }

  return (
    <div className="min-h-screen bg-slate-950 flex">
      {/* Sidebar */}
      <aside className="hidden lg:flex flex-col w-60 shrink-0 border-r border-white/5 bg-slate-950">
        <div className="flex items-center gap-2.5 px-5 h-16 border-b border-white/5">
          <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-500 flex items-center justify-center">
            <Zap className="w-5 h-5 text-slate-950" strokeWidth={2.5} />
          </span>
          <div>
            <p className="text-sm font-extrabold text-white leading-tight">TopUpZone</p>
            <p className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider">Admin Panel</p>
          </div>
        </div>
        <nav className="flex-1 px-3 py-4 space-y-1">
          {NAV.map((item) => (
            <button
              key={item.key}
              onClick={() => navigate(item.key)}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                tab === item.key
                  ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/25'
                  : 'text-slate-400 hover:text-white hover:bg-white/5 border border-transparent'
              }`}
            >
              <item.icon className="w-4 h-4" />
              {item.label}
            </button>
          ))}
        </nav>
        <div className="px-3 py-4 border-t border-white/5 space-y-1">
          <a href="#/" className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-slate-400 hover:text-white hover:bg-white/5 transition-colors">
            <ExternalLink className="w-4 h-4" />
            View Store
          </a>
          <button
            onClick={() => { sessionStorage.removeItem(AUTH_KEY); setAuthed(false); }}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-slate-400 hover:text-rose-300 hover:bg-rose-500/10 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile top bar */}
        <div className="lg:hidden sticky top-0 z-30 bg-slate-950/90 backdrop-blur border-b border-white/5">
          <div className="flex items-center justify-between px-4 h-14">
            <p className="text-sm font-extrabold text-white">TopUpZone <span className="text-emerald-400">Admin</span></p>
            <button
              onClick={() => { sessionStorage.removeItem(AUTH_KEY); setAuthed(false); }}
              className="text-xs font-semibold text-slate-400 hover:text-rose-300"
            >
              Sign out
            </button>
          </div>
          <div className="flex gap-1 px-3 pb-2 overflow-x-auto">
            {NAV.map((item) => (
              <button
                key={item.key}
                onClick={() => navigate(item.key)}
                className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                  tab === item.key ? 'bg-emerald-400 text-slate-950' : 'bg-slate-900 text-slate-400 border border-white/10'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {tab === 'dashboard' && <AdminDashboard />}
          {tab === 'games' && <AdminGames />}
          {tab === 'orders' && <AdminOrders />}
          {tab === 'promos' && <AdminPromos />}
          {tab === 'payments' && <AdminPayments />}
        </main>
      </div>
    </div>
  );
}
