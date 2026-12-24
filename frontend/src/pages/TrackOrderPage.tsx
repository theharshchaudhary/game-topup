import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useCart } from '@/lib/cart-context';
import { formatCurrency, formatDateTime } from '@/lib/format';
import type { Order, OrderStatus } from '@/lib/types';
import { Search, Loader2, Clock, CheckCircle2, XCircle, PackageSearch, AlertCircle } from 'lucide-react';

const STATUS_STEPS: { key: OrderStatus; label: string; desc: string }[] = [
  { key: 'pending', label: 'Order Placed', desc: 'Waiting for your payment' },
  { key: 'paid', label: 'Payment Received', desc: 'Payment confirmed by our system' },
  { key: 'processing', label: 'Processing', desc: 'Credits are being delivered to your account' },
  { key: 'completed', label: 'Completed', desc: 'Top up delivered successfully' },
];

function statusIndex(status: OrderStatus): number {
  const order: OrderStatus[] = ['pending', 'paid', 'processing', 'completed'];
  return Math.max(order.indexOf(status), 0);
}

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const styles: Record<OrderStatus, string> = {
    pending: 'bg-amber-500/15 border-amber-500/30 text-amber-300',
    paid: 'bg-cyan-500/15 border-cyan-500/30 text-cyan-300',
    processing: 'bg-blue-500/15 border-blue-500/30 text-blue-300',
    completed: 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300',
    failed: 'bg-rose-500/15 border-rose-500/30 text-rose-300',
    refunded: 'bg-slate-500/15 border-slate-500/30 text-slate-300',
    expired: 'bg-slate-500/15 border-slate-500/30 text-slate-400',
  };
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[11px] font-bold uppercase tracking-wide ${styles[status]}`}>
      {status === 'completed' && <CheckCircle2 className="w-3 h-3" />}
      {status === 'failed' && <XCircle className="w-3 h-3" />}
      {(status === 'pending' || status === 'processing') && <Clock className="w-3 h-3" />}
      {status}
    </span>
  );
}

export default function TrackOrderPage({ reference }: { reference?: string }) {
  const [input, setInput] = useState(reference ?? '');
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(false);
  const [notFound, setNotFound] = useState(false);

  const lookup = async (ref: string) => {
    if (!ref.trim()) return;
    setLoading(true);
    setNotFound(false);
    setOrder(null);
    const result = await api.getOrder(ref.trim());
    if (result) setOrder(result);
    else setNotFound(true);
    setLoading(false);
  };

  useEffect(() => {
    if (reference) {
      setInput(reference);
      lookup(reference);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reference]);

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-black text-white">Track Your Order</h1>
        <p className="text-slate-400 text-sm mt-2">Enter your order reference (e.g. INV-20261024) to check its status.</p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          lookup(input);
        }}
        className="flex gap-2"
      >
        <div className="relative flex-1">
          <PackageSearch className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input
            value={input}
            onChange={(e) => setInput(e.target.value.toUpperCase())}
            placeholder="INV-XXXXXXXX"
            className="w-full bg-slate-900 border border-white/10 rounded-xl pl-11 pr-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500/50 focus:ring-2 focus:ring-emerald-500/15 transition"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="bg-emerald-400 hover:bg-emerald-300 disabled:opacity-50 text-slate-950 font-bold px-6 rounded-xl transition-colors flex items-center gap-2"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
          Search
        </button>
      </form>

      {notFound && (
        <div className="mt-8 flex items-start gap-3 bg-rose-500/10 border border-rose-500/20 rounded-2xl px-5 py-4">
          <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-bold text-rose-300">Order not found</p>
            <p className="text-sm text-slate-400 mt-0.5">Double-check your reference number or contact support for help.</p>
          </div>
        </div>
      )}

      {order && <OrderDetail order={order} />}
    </div>
  );
}

export function OrderDetail({ order }: { order: Order }) {
  const { addItem } = useCart();
  const failed = order.status === 'failed' || order.status === 'expired';
  const currentStep = statusIndex(order.status);

  return (
    <div className="mt-8 space-y-5">
      <div className="bg-slate-900 border border-white/10 rounded-2xl overflow-hidden">
        <div className="bg-slate-950/60 px-5 py-4 flex flex-wrap items-center justify-between gap-2 border-b border-white/5">
          <div>
            <p className="text-xs text-slate-400 uppercase tracking-wider font-bold">Reference</p>
            <p className="text-lg font-black text-white">{order.reference}</p>
          </div>
          <div className="text-right">
            <OrderStatusBadge status={order.status} />
            <p className="text-[11px] text-slate-500 mt-1">Updated {formatDateTime(order.updatedAt)}</p>
          </div>
        </div>

        {/* Timeline */}
        {!failed ? (
          <div className="px-5 py-6">
            <div className="relative">
              {STATUS_STEPS.map((step, i) => {
                const done = i < currentStep;
                const current = i === currentStep;
                const isLast = i === STATUS_STEPS.length - 1;
                return (
                  <div key={step.key} className="relative flex gap-4 pb-8 last:pb-0">
                    {!isLast && (
                      <div
                        className={`absolute left-[13px] top-7 bottom-0 w-0.5 ${done ? 'bg-emerald-400' : 'bg-slate-700'}`}
                      />
                    )}
                    <span
                      className={`relative z-10 w-7 h-7 rounded-full flex items-center justify-center shrink-0 border-2 ${
                        done
                          ? 'bg-emerald-400 border-emerald-400'
                          : current
                            ? 'bg-slate-900 border-emerald-400'
                            : 'bg-slate-900 border-slate-700'
                      }`}
                    >
                      {done && <CheckCircle2 className="w-4 h-4 text-slate-950" />}
                      {current && <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />}
                    </span>
                    <div>
                      <p className={`text-sm font-bold ${done || current ? 'text-white' : 'text-slate-500'}`}>{step.label}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{step.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>
            {order.status === 'pending' && (
              <div className="mt-4 bg-cyan-500/5 border border-cyan-500/20 rounded-xl px-4 py-3">
                <p className="text-xs font-bold text-cyan-300 uppercase tracking-wider mb-1">Awaiting payment</p>
                <p className="text-sm text-slate-300">
                  Complete your payment of <span className="font-bold text-white">{formatCurrency(order.total)}</span> via{' '}
                  {order.paymentMethodName}. Credits are delivered automatically once payment is confirmed.
                </p>
              </div>
            )}
          </div>
        ) : (
          <div className="px-5 py-6">
            <div className="flex items-start gap-3 bg-rose-500/10 border border-rose-500/20 rounded-xl px-4 py-4">
              <XCircle className="w-5 h-5 text-rose-400 shrink-0" />
              <div>
                <p className="text-sm font-bold text-rose-300">
                  {order.status === 'failed' ? 'Payment failed' : 'Order expired'}
                </p>
                <p className="text-sm text-slate-400 mt-0.5">
                  If you were charged, contact support with your reference number for a refund or retry.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Details */}
      <div className="bg-slate-900 border border-white/10 rounded-2xl p-5 space-y-4">
        <h3 className="text-sm font-bold text-white uppercase tracking-wider">Order Details</h3>
        {order.items.map((item, i) => (
          <div key={i} className="flex justify-between text-sm">
            <span className="text-slate-300">{item.denominationName} × {item.quantity}</span>
            <span className="text-white font-semibold">{formatCurrency(item.price * item.quantity)}</span>
          </div>
        ))}
        <div className="border-t border-white/5 pt-3 space-y-2 text-sm">
          <div className="flex justify-between"><span className="text-slate-400">Subtotal</span><span className="text-white">{formatCurrency(order.subtotal)}</span></div>
          <div className="flex justify-between"><span className="text-slate-400">Payment fee</span><span className="text-white">{formatCurrency(order.fee)}</span></div>
          {order.discount > 0 && (
            <div className="flex justify-between text-emerald-400">
              <span>Discount ({order.promoCode})</span><span>−{formatCurrency(order.discount)}</span>
            </div>
          )}
          <div className="flex justify-between border-t border-white/5 pt-2.5">
            <span className="text-slate-300 font-bold">Total</span>
            <span className="text-lg font-black text-emerald-400">{formatCurrency(order.total)}</span>
          </div>
        </div>
        <div className="border-t border-white/5 pt-3 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-sm">
          <p className="text-slate-400">Game: <span className="text-white">{order.gameTitle ?? '—'}</span></p>
          <p className="text-slate-400">Player ID: <span className="text-white">{order.userId ?? '—'}</span></p>
          {order.serverId && <p className="text-slate-400">Server: <span className="text-white">{order.serverId}</span></p>}
          <p className="text-slate-400">Email: <span className="text-white">{order.contactEmail}</span></p>
          <p className="text-slate-400">Paid via: <span className="text-white">{order.paymentMethodName}</span></p>
          <p className="text-slate-400">Placed: <span className="text-white">{formatDateTime(order.createdAt)}</span></p>
        </div>
      </div>

      <button
        onClick={() =>
          addItem({
            gameId: order.gameId ?? '',
            gameTitle: order.gameTitle ?? '',
            gameIcon: 'https://images.pexels.com/photos/9072394/pexels-photo-9072394.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
            denominationId: order.items[0]?.denominationId ?? '',
            denominationName: order.items[0]?.denominationName ?? '',
            quantity: order.items[0]?.quantity ?? 1,
            price: order.items[0]?.price ?? 0,
            userId: order.userId ?? '',
            serverId: order.serverId,
          })
        }
        className="w-full bg-white/5 hover:bg-white/10 border border-white/10 text-white text-sm font-bold py-3 rounded-xl transition-colors"
      >
        Order Again
      </button>
    </div>
  );
}
