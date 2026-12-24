import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { formatDateTime } from '@/lib/format';
import { useSettings } from '@/lib/settings-context';
import { useLoad } from '@/lib/use-load';
import { ORDER_STATUSES, type Order, type OrderStatus } from '@/lib/types';
import { OrderStatusBadge } from '@/components/OrderStatusBadge';
import { LoadError, Spinner } from '@/components/feedback';
import { ChevronDown, Eye, Search, Trash2 } from 'lucide-react';
import { IconButton, Modal, PageHeader, secondaryBtn, useAction } from './ui';

export function AdminOrders() {
  const { money } = useSettings();
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<OrderStatus | ''>('');
  const [page, setPage] = useState(1);
  const [viewingId, setViewingId] = useState<string | null>(null);
  const { run } = useAction();

  const { data, error, reload } = useLoad(
    () => api.adminListOrders({ page, status: filter, search }),
    JSON.stringify([page, filter, search])
  );

  // Search once typing pauses.
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(query.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  if (error && !data) return <LoadError message={error} onRetry={reload} />;
  if (!data) return <Spinner />;

  const orders = data.data;
  const viewing = orders.find((o) => o.id === viewingId);

  const setStatus = async (o: Order, status: OrderStatus) => {
    if (status === o.status) return;
    if (await run(() => api.adminUpdateOrderStatus(o.id, status), `${o.reference} is now ${status}.`)) reload();
  };

  const remove = async (o: Order) => {
    if (!window.confirm(`Delete order ${o.reference}? This cannot be undone.`)) return;
    if (await run(() => api.adminDeleteOrder(o.id), 'Order deleted.')) {
      setViewingId(null);
      if (orders.length === 1 && page > 1) setPage(page - 1);
      else reload();
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Orders" text={`${data.meta.total} ${filter || search ? 'matching' : 'total'} · ${data.meta.awaiting} awaiting action`}>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search orders"
              placeholder="Search reference, email, ID…"
              className="bg-slate-900 border border-white/10 rounded-lg pl-9 pr-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-brand-500/50 w-56"
            />
          </div>
          <select
            value={filter}
            onChange={(e) => {
              setFilter(e.target.value as OrderStatus | '');
              setPage(1);
            }}
            aria-label="Filter by status"
            className="bg-slate-900 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-brand-500/50 cursor-pointer"
          >
            <option value="">All statuses</option>
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
      </PageHeader>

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
              {orders.map((o) => (
                <tr key={o.id} className="border-b border-white/5 last:border-0 hover:bg-white/[0.02] transition-colors">
                  <td className="px-5 py-3 font-bold text-brand-400">{o.reference}</td>
                  <td className="px-5 py-3 text-slate-300">
                    <p>{o.contactEmail}</p>
                    {o.userId && <p className="text-xs text-slate-500">ID: {o.userId}{o.items.length > 1 && ` +${o.items.length - 1} more`}</p>}
                  </td>
                  <td className="px-5 py-3 text-slate-300">{o.gameTitle ?? '—'}</td>
                  <td className="px-5 py-3 text-white font-semibold">{money(o.total)}</td>
                  <td className="px-5 py-3 text-slate-400">{o.paymentMethodName}</td>
                  <td className="px-5 py-3">
                    <div className="relative">
                      <select
                        value={o.status}
                        onChange={(e) => setStatus(o, e.target.value as OrderStatus)}
                        className="appearance-none bg-transparent text-transparent absolute inset-0 w-full cursor-pointer opacity-0"
                        aria-label={`Change status for ${o.reference}`}
                      >
                        {ORDER_STATUSES.map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                      <div className="pointer-events-none flex items-center gap-1">
                        <OrderStatusBadge status={o.status} />
                        <ChevronDown className="w-3 h-3 text-slate-500" />
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3 text-slate-500 text-xs">{formatDateTime(o.createdAt)}</td>
                  <td className="px-5 py-3">
                    <div className="flex items-center justify-end gap-1.5">
                      <IconButton label={`View ${o.reference}`} onClick={() => setViewingId(o.id)}><Eye className="w-4 h-4" /></IconButton>
                      <IconButton label={`Delete ${o.reference}`} danger onClick={() => remove(o)}><Trash2 className="w-4 h-4" /></IconButton>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {orders.length === 0 && <p className="px-5 py-10 text-center text-sm text-slate-500">No orders match your filters.</p>}
      </div>

      {data.meta.last_page > 1 && (
        <div className="flex items-center justify-center gap-3 text-sm text-slate-400">
          <button disabled={page <= 1} onClick={() => setPage(page - 1)} className={secondaryBtn}>Previous</button>
          Page {data.meta.current_page} of {data.meta.last_page}
          <button disabled={page >= data.meta.last_page} onClick={() => setPage(page + 1)} className={secondaryBtn}>Next</button>
        </div>
      )}

      {viewing && (
        <Modal
          title={viewing.reference}
          onClose={() => setViewingId(null)}
          footer={<button onClick={() => setViewingId(null)} className={secondaryBtn}>Close</button>}
        >
            <div className="space-y-4 text-sm">
              <div className="grid sm:grid-cols-2 gap-x-6 gap-y-2 break-words">
                <p className="text-slate-400">Email: <span className="text-white">{viewing.contactEmail}</span></p>
                <p className="text-slate-400">Payment: <span className="text-white">{viewing.paymentMethodName}</span></p>
                <p className="text-slate-400">Placed: <span className="text-white">{formatDateTime(viewing.createdAt)}</span></p>
              </div>
              <div className="border-t border-white/5 pt-3 space-y-2">
                {viewing.items.map((item, i) => (
                  <div key={i} className="flex justify-between">
                    <span className="text-slate-300 min-w-0">
                      {item.gameTitle}: {item.denominationName} × {item.quantity}
                      <span className="block text-xs text-slate-400 break-all">
                        {item.userId && <>Player ID: <strong className="text-white select-all">{item.userId}</strong> </>}
                        {item.serverId && <>Server: <strong className="text-white select-all">{item.serverId}</strong></>}
                      </span>
                    </span>
                    <span className="text-white font-semibold">{money(item.price * item.quantity)}</span>
                  </div>
                ))}
              </div>
              <div className="border-t border-white/5 pt-3 space-y-1.5">
                <div className="flex justify-between"><span className="text-slate-400">Subtotal</span><span className="text-white">{money(viewing.subtotal)}</span></div>
                <div className="flex justify-between"><span className="text-slate-400">Fee</span><span className="text-white">{money(viewing.fee)}</span></div>
                {viewing.discount > 0 && (
                  <div className="flex justify-between text-green-400"><span>Discount ({viewing.promoCode})</span><span>−{money(viewing.discount)}</span></div>
                )}
                <div className="flex justify-between border-t border-white/5 pt-2">
                  <span className="text-slate-300 font-bold">Total</span>
                  <span className="text-lg font-black text-brand-400">{money(viewing.total)}</span>
                </div>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Update status</p>
                <div className="flex flex-wrap gap-1.5">
                  {ORDER_STATUSES.map((s) => (
                    <button
                      key={s}
                      onClick={() => setStatus(viewing, s)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase border transition-colors ${
                        viewing.status === s
                          ? 'bg-brand-400 border-brand-400 text-brand-950'
                          : 'bg-slate-950/50 border-white/10 text-slate-300 hover:border-brand-500/40'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            </div>
        </Modal>
      )}
    </div>
  );
}
