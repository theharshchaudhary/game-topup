import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { formatCurrency, formatDateTime } from '@/lib/format';
import type { Order, OrderStatus } from '@/lib/types';
import { OrderStatusBadge } from '@/pages/TrackOrderPage';
import { Search, Trash2, Eye, X, ChevronDown } from 'lucide-react';

const STATUSES: OrderStatus[] = ['pending', 'paid', 'processing', 'completed', 'failed', 'refunded', 'expired'];

export function AdminOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<OrderStatus | 'all'>('all');
  const [viewing, setViewing] = useState<Order | null>(null);

  const load = () => api.adminListOrders().then(setOrders);
  useEffect(() => { load(); }, []);

  const filtered = orders
    .filter((o) => filter === 'all' || o.status === filter)
    .filter(
      (o) =>
        !query.trim() ||
        o.reference.toLowerCase().includes(query.toLowerCase()) ||
        o.contactEmail.toLowerCase().includes(query.toLowerCase()) ||
        (o.gameTitle ?? '').toLowerCase().includes(query.toLowerCase()) ||
        (o.userId ?? '').includes(query)
    );

  const setStatus = async (o: Order, status: OrderStatus) => {
    await api.adminUpdateOrderStatus(o.id, status);
    load();
  };

  const remove = async (o: Order) => {
    if (!window.confirm(`Delete order ${o.reference}? This cannot be undone.`)) return;
    await api.adminDeleteOrder(o.id);
    setViewing(null);
    load();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-black text-white">Orders</h2>
          <p className="text-sm text-slate-400 mt-0.5">
            {orders.length} total · {orders.filter((o) => o.status === 'pending' || o.status === 'processing').length} awaiting action
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search reference, email, ID…"
              className="bg-slate-900 border border-white/10 rounded-lg pl-9 pr-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500/50 w-56"
            />
          </div>
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value as OrderStatus | 'all')}
            className="bg-slate-900 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500/50 cursor-pointer"
          >
            <option value="all">All statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="bg-slate-900 border border-white/10 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-slate-500 uppercase tracking-wider border-b border-white/5">
                <th className="px-5 py-3 font-bold">Reference</th>
                <th className="px-5 py-3 font-bold">Customer</th>
                <th className="px-5 py-3 font-bold">Game</th>
                <th className="px-5 py-3 font-bold">Total</th>
                <th className="px-5 py-3 font-bold">Payment</th>
                <th className="px-5 py-3 font-bold">Status</th>
                <th className="px-5 py-3 font-bold">Date</th>
                <th className="px-5 py-3 font-bold text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((o) => (
                <tr key={o.id} className="border-b border-white/5 last:border-0 hover:bg-white/[0.02] transition-colors">
                  <td className="px-5 py-3 font-bold text-emerald-400">{o.reference}</td>
                  <td className="px-5 py-3 text-slate-300">
                    <p>{o.contactEmail}</p>
                    {o.userId && <p className="text-xs text-slate-500">ID: {o.userId}</p>}
                  </td>
                  <td className="px-5 py-3 text-slate-300">{o.gameTitle ?? '—'}</td>
                  <td className="px-5 py-3 text-white font-semibold">{formatCurrency(o.total)}</td>
                  <td className="px-5 py-3 text-slate-400">{o.paymentMethodName}</td>
                  <td className="px-5 py-3">
                    <div className="relative">
                      <select
                        value={o.status}
                        onChange={(e) => setStatus(o, e.target.value as OrderStatus)}
                        className="appearance-none bg-transparent text-transparent absolute inset-0 w-full cursor-pointer opacity-0"
                        aria-label={`Change status for ${o.reference}`}
                      />
                      <div className="pointer-events-none flex items-center gap-1">
                        <OrderStatusBadge status={o.status} />
                        <ChevronDown className="w-3 h-3 text-slate-500" />
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3 text-slate-500 text-xs">{formatDateTime(o.createdAt)}</td>
                  <td className="px-5 py-3">
                    <div className="flex items-center justify-end gap-1.5">
                      <button onClick={() => setViewing(o)} className="p-2 rounded-lg text-slate-400 hover:text-cyan-300 hover:bg-cyan-500/10 transition-colors">
                        <Eye className="w-4 h-4" />
                      </button>
                      <button onClick={() => remove(o)} className="p-2 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filtered.length === 0 && <p className="px-5 py-10 text-center text-sm text-slate-500">No orders match your filters.</p>}
      </div>

      {viewing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm" onClick={() => setViewing(null)} />
          <div className="relative w-full max-w-lg bg-slate-900 border border-white/10 rounded-2xl shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-slate-900 border-b border-white/5 px-6 py-4 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-white">{viewing.reference}</h3>
                <OrderStatusBadge status={viewing.status} />
              </div>
              <button onClick={() => setViewing(null)} className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/5">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="px-6 py-5 space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-x-6 gap-y-2">
                <p className="text-slate-400">Game: <span className="text-white">{viewing.gameTitle ?? '—'}</span></p>
                <p className="text-slate-400">Player ID: <span className="text-white">{viewing.userId ?? '—'}</span></p>
                {viewing.serverId && <p className="text-slate-400">Server: <span className="text-white">{viewing.serverId}</span></p>}
                <p className="text-slate-400">Email: <span className="text-white">{viewing.contactEmail}</span></p>
                <p className="text-slate-400">Payment: <span className="text-white">{viewing.paymentMethodName}</span></p>
                <p className="text-slate-400">Placed: <span className="text-white">{formatDateTime(viewing.createdAt)}</span></p>
              </div>
              <div className="border-t border-white/5 pt-3 space-y-2">
                {viewing.items.map((item, i) => (
                  <div key={i} className="flex justify-between">
                    <span className="text-slate-300">{item.denominationName} × {item.quantity}</span>
                    <span className="text-white font-semibold">{formatCurrency(item.price * item.quantity)}</span>
                  </div>
                ))}
              </div>
              <div className="border-t border-white/5 pt-3 space-y-1.5">
                <div className="flex justify-between"><span className="text-slate-400">Subtotal</span><span className="text-white">{formatCurrency(viewing.subtotal)}</span></div>
                <div className="flex justify-between"><span className="text-slate-400">Fee</span><span className="text-white">{formatCurrency(viewing.fee)}</span></div>
                {viewing.discount > 0 && (
                  <div className="flex justify-between text-emerald-400"><span>Discount ({viewing.promoCode})</span><span>−{formatCurrency(viewing.discount)}</span></div>
                )}
                <div className="flex justify-between border-t border-white/5 pt-2">
                  <span className="text-slate-300 font-bold">Total</span>
                  <span className="text-lg font-black text-emerald-400">{formatCurrency(viewing.total)}</span>
                </div>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Update status</p>
                <div className="flex flex-wrap gap-1.5">
                  {STATUSES.map((s) => (
                    <button
                      key={s}
                      onClick={() => setStatus(viewing, s)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase border transition-colors ${
                        viewing.status === s
                          ? 'bg-emerald-400 border-emerald-400 text-slate-950'
                          : 'bg-slate-950/50 border-white/10 text-slate-300 hover:border-emerald-500/40'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
