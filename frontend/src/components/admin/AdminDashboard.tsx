import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { formatCurrency, timeAgo } from '@/lib/format';
import type { AdminStats } from '@/lib/types';
import { OrderStatusBadge } from '@/pages/TrackOrderPage';
import { DollarSign, ShoppingCart, Clock, TrendingUp, Gamepad2, ArrowRight } from 'lucide-react';

export function AdminDashboard() {
  const [stats, setStats] = useState<AdminStats | null>(null);

  useEffect(() => {
    api.adminStats().then(setStats);
  }, []);

  if (!stats) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-pulse">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="h-28 bg-slate-800/60 rounded-2xl" />
        ))}
      </div>
    );
  }

  const maxRevenue = Math.max(...stats.revenueByDay.map((d) => d.total), 1);

  return (
    <div className="space-y-6">
      {/* Stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={DollarSign} label="Total Revenue" value={formatCurrency(stats.revenue)} accent="emerald" />
        <StatCard icon={ShoppingCart} label="Total Orders" value={String(stats.orders)} accent="cyan" />
        <StatCard icon={CheckCircle} label="Completed" value={String(stats.completedOrders)} accent="green" />
        <StatCard icon={Clock} label="Pending / Processing" value={String(stats.pendingOrders)} accent="amber" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Revenue chart */}
        <div className="lg:col-span-3 bg-slate-900 border border-white/10 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">Revenue — Last 7 Days</h3>
              <p className="text-xs text-slate-500 mt-0.5">Completed orders only</p>
            </div>
            <TrendingUp className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="flex items-end justify-between gap-3 h-48">
            {stats.revenueByDay.map((day) => {
              const pct = (day.total / maxRevenue) * 100;
              return (
                <div key={day.date} className="flex-1 flex flex-col items-center gap-2 group">
                  <span className="text-[10px] font-bold text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity">
                    {formatCurrency(day.total)}
                  </span>
                  <div className="w-full bg-slate-800 rounded-t-lg relative overflow-hidden" style={{ height: '160px' }}>
                    <div
                      className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-emerald-500 to-cyan-400 rounded-t-lg transition-all duration-500"
                      style={{ height: `${Math.max(pct, 2)}%` }}
                    />
                  </div>
                  <span className="text-[10px] text-slate-500 font-semibold">
                    {new Date(day.date).toLocaleDateString('en-US', { weekday: 'short' })}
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
            <Gamepad2 className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="space-y-3">
            {stats.topGames.map((g, i) => (
              <div key={g.gameId} className="flex items-center gap-3">
                <span className="w-6 text-center text-xs font-black text-slate-600">#{i + 1}</span>
                <img src={g.icon} alt="" className="w-9 h-9 rounded-lg object-cover" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-white truncate">{g.title}</p>
                  <p className="text-[11px] text-slate-500">{g.orders} orders</p>
                </div>
                <span className="text-sm font-bold text-emerald-400">{formatCurrency(g.revenue)}</span>
              </div>
            ))}
            {stats.topGames.length === 0 && <p className="text-sm text-slate-500">No order data yet.</p>}
          </div>
        </div>
      </div>

      {/* Recent orders */}
      <div className="bg-slate-900 border border-white/10 rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-white/5 flex items-center justify-between">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider">Recent Orders</h3>
          <a href="#/admin/orders" className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 flex items-center gap-1">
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
                  <td className="px-5 py-3 font-bold text-emerald-400">{o.reference}</td>
                  <td className="px-5 py-3 text-slate-300">{o.gameTitle ?? '—'}</td>
                  <td className="px-5 py-3 text-white font-semibold">{formatCurrency(o.total)}</td>
                  <td className="px-5 py-3"><OrderStatusBadge status={o.status} /></td>
                  <td className="px-5 py-3 text-slate-500">{timeAgo(o.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function CheckCircle(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
      <polyline points="22 4 12 14.01 9 11.01" />
    </svg>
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
    emerald: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
    cyan: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/20',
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
