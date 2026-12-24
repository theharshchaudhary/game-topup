import { api, assetUrl } from '@/lib/api';
import { timeAgo } from '@/lib/format';
import { useSettings } from '@/lib/settings-context';
import { useLoad } from '@/lib/use-load';
import { OrderStatusBadge } from '@/components/OrderStatusBadge';
import { LoadError } from '@/components/feedback';
import { ArrowRight, CheckCircle2, Clock, DollarSign, Gamepad2, ShoppingCart, TrendingUp } from 'lucide-react';

export function AdminDashboard() {
  const { money } = useSettings();
  const { data: stats, error, reload } = useLoad(api.adminStats);

  if (error) return <LoadError message={error} onRetry={reload} />;
  if (!stats) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-pulse">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-28 bg-slate-800/60 rounded-2xl" />
        ))}
      </div>
    );
  }

  const maxRevenue = Math.max(...stats.revenueByDay.map((d) => d.total), 1);

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-black text-white">Dashboard</h1>
      {/* Stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={DollarSign} label="Total Revenue" value={money(stats.revenue)} accent="emerald" />
        <StatCard icon={ShoppingCart} label="Total Orders" value={String(stats.orders)} accent="cyan" />
        <StatCard icon={CheckCircle2} label="Completed" value={String(stats.completedOrders)} accent="green" />
        <StatCard icon={Clock} label="Awaiting Action" value={String(stats.pendingOrders)} accent="amber" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Revenue chart */}
        <div className="lg:col-span-3 bg-slate-900 border border-white/10 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">Revenue — Last 7 Days</h3>
              <p className="text-xs text-slate-500 mt-0.5">Completed orders only</p>
            </div>
            <TrendingUp className="w-4 h-4 text-brand-400" />
          </div>
          <div className="flex items-end justify-between gap-3 h-48">
            {stats.revenueByDay.map((day) => {
              const pct = (day.total / maxRevenue) * 100;
              return (
                <div key={day.date} className="flex-1 min-w-0 flex flex-col items-center gap-2 group" title={`${day.date}: ${money(day.total)}`}>
                  <span className="text-[10px] font-bold text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                    {money(day.total)}
                  </span>
                  <div className="w-full bg-slate-800 rounded-t-lg relative overflow-hidden" style={{ height: '160px' }}>
                    <div
                      className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-brand-500 to-accent-400 rounded-t-lg transition-all duration-500"
                      style={{ height: `${day.total > 0 ? Math.max(pct, 2) : 0}%` }}
                    />
                  </div>
                  <span className="text-[10px] text-slate-500 font-semibold">
                    {new Date(`${day.date}T00:00`).toLocaleDateString(undefined, { weekday: 'short' })}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Top games */}
        <div className="lg:col-span-2 bg-slate-900 border border-white/10 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-5">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">Top Games</h3>
            <Gamepad2 className="w-4 h-4 text-accent-400" />
          </div>
          <div className="space-y-3">
            {stats.topGames.map((g, i) => (
              <div key={g.title} className="flex items-center gap-3">
                <span className="w-6 text-center text-xs font-black text-slate-600">#{i + 1}</span>
                <img src={assetUrl(g.icon)} alt="" className="w-9 h-9 rounded-lg object-cover" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-white truncate">{g.title}</p>
                  <p className="text-[11px] text-slate-500">{g.orders} orders</p>
                </div>
                <span className="text-sm font-bold text-brand-400">{money(g.revenue)}</span>
              </div>
            ))}
            {stats.topGames.length === 0 && <p className="text-sm text-slate-500">No completed orders yet.</p>}
          </div>
        </div>
      </div>

      {/* Recent orders */}
      <div className="bg-slate-900 border border-white/10 rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-white/5 flex items-center justify-between">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider">Recent Orders</h3>
          <a href="/admin/orders" className="text-xs font-semibold text-brand-400 hover:text-brand-300 flex items-center gap-1">
            View all <ArrowRight className="w-3 h-3" />
          </a>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-slate-500 uppercase tracking-wider border-b border-white/5">
                <th className="px-5 py-3 font-bold">Reference</th>
                <th className="px-5 py-3 font-bold">Game</th>
                <th className="px-5 py-3 font-bold">Total</th>
                <th className="px-5 py-3 font-bold">Status</th>
                <th className="px-5 py-3 font-bold">Placed</th>
              </tr>
            </thead>
            <tbody>
              {stats.recentOrders.map((o) => (
                <tr key={o.id} className="border-b border-white/5 last:border-0 hover:bg-white/[0.02] transition-colors">
                  <td className="px-5 py-3 font-bold text-brand-400">{o.reference}</td>
                  <td className="px-5 py-3 text-slate-300">{o.gameTitle ?? '—'}</td>
                  <td className="px-5 py-3 text-white font-semibold">{money(o.total)}</td>
                  <td className="px-5 py-3"><OrderStatusBadge status={o.status} /></td>
                  <td className="px-5 py-3 text-slate-500">{timeAgo(o.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {stats.recentOrders.length === 0 && <p className="px-5 py-10 text-center text-sm text-slate-500">No orders yet.</p>}
        </div>
      </div>
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  accent,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  accent: 'emerald' | 'cyan' | 'green' | 'amber';
}) {
  const accents = {
    emerald: 'text-brand-400 bg-brand-500/10 border-brand-500/20',
    cyan: 'text-accent-400 bg-accent-500/10 border-accent-500/20',
    green: 'text-green-400 bg-green-500/10 border-green-500/20',
    amber: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
  };
  return (
    <div className="bg-slate-900 border border-white/10 rounded-2xl p-5 flex items-start justify-between">
      <div>
        <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">{label}</p>
        <p className="text-2xl font-black text-white mt-2">{value}</p>
      </div>
      <span className={`w-10 h-10 rounded-xl border flex items-center justify-center ${accents[accent]}`}>
        <Icon className="w-5 h-5" />
      </span>
    </div>
  );
}
