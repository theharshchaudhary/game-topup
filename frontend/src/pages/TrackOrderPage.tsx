import { useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { useCart } from '@/lib/cart-context';
import { navigate } from '@/lib/router';
import { useSettings } from '@/lib/settings-context';
import { useLoad } from '@/lib/use-load';
import { formatDateTime } from '@/lib/format';
import type { Order, OrderStatus } from '@/lib/types';
import { LoadError } from '@/components/feedback';
import { OrderStatusBadge } from '@/components/OrderStatusBadge';
import { PaymentInstructions } from '@/components/PaymentInstructions';
import { Search, Loader2, CheckCircle2, XCircle, PackageSearch, AlertCircle } from 'lucide-react';

const STATUS_STEPS: { key: OrderStatus; label: string; desc: string }[] = [
  { key: 'pending', label: 'Order Placed', desc: 'Waiting for your payment' },
  { key: 'paid', label: 'Payment Received', desc: 'Payment confirmed by our system' },
  { key: 'processing', label: 'Processing', desc: 'Your top up is being delivered to your account' },
  { key: 'completed', label: 'Completed', desc: 'Top up delivered successfully' },
];

const ENDED: Partial<Record<OrderStatus, { title: string; text: string }>> = {
  failed: { title: 'Order failed', text: 'If you were charged, contact support with your reference number for a refund or retry.' },
  expired: { title: 'Order expired', text: 'We did not receive your payment in time. If you did pay, contact support with your reference number.' },
  refunded: { title: 'Order refunded', text: 'Your payment for this order has been returned.' },
};

function statusIndex(status: OrderStatus): number {
  const order: OrderStatus[] = ['pending', 'paid', 'processing', 'completed'];
  return Math.max(order.indexOf(status), 0);
}

export default function TrackOrderPage({ reference }: { reference?: string }) {
  const [input, setInput] = useState(reference ?? '');
  const { data: order, error, loading, reload } = useLoad(async () => {
    if (!reference) return null;
    try {
      return await api.getOrder(reference);
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) return null;
      throw e;
    }
  });
  const notFound = reference !== undefined && !loading && !error && !order;

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-black text-white">Track Your Order</h1>
        <p className="text-slate-400 text-sm mt-2">Enter your order reference to check its status.</p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          // Tolerates pasted spaces and punctuation around the reference.
          const ref = input.replace(/[^\w-]/g, '');
          if (!ref) return;
          if (ref === reference) reload();
          else navigate(`/order/${ref}`);
        }}
        className="flex gap-2"
      >
        <div className="relative flex-1">
          <PackageSearch className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input
            value={input}
            onChange={(e) => setInput(e.target.value.toUpperCase())}
            aria-label="Order reference"
            placeholder="INV-XXXXXXXX"
            className="w-full bg-slate-900 border border-white/10 rounded-xl pl-11 pr-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-brand-500/50 focus:ring-2 focus:ring-brand-500/15 transition"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="bg-brand-400 hover:bg-brand-300 disabled:opacity-50 text-brand-950 font-bold px-6 rounded-xl transition-colors flex items-center gap-2"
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

      {error && <LoadError message={error} onRetry={reload} />}
      {order && <OrderDetail order={order} />}
    </div>
  );
}

function OrderDetail({ order }: { order: Order }) {
  const { addItem } = useCart();
  const { money } = useSettings();
  const ended = ENDED[order.status];
  // Products that have since been deleted cannot be ordered again.
  const repeatable = order.items.filter((i) => i.gameId && i.denominationId);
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
        {!ended ? (
          <div className="px-5 py-6">
            <div className="relative">
              {STATUS_STEPS.map((step, i) => {
                const done = i < currentStep || order.status === 'completed';
                const current = !done && i === currentStep;
                const isLast = i === STATUS_STEPS.length - 1;
                return (
                  <div key={step.key} className="relative flex gap-4 pb-8 last:pb-0">
                    {!isLast && (
                      <div
                        className={`absolute left-[13px] top-7 bottom-0 w-0.5 ${done ? 'bg-brand-400' : 'bg-slate-700'}`}
                      />
                    )}
                    <span
                      className={`relative z-10 w-7 h-7 rounded-full flex items-center justify-center shrink-0 border-2 ${
                        done
                          ? 'bg-brand-400 border-brand-400'
                          : current
                            ? 'bg-slate-900 border-brand-400'
                            : 'bg-slate-900 border-slate-700'
                      }`}
                    >
                      {done && <CheckCircle2 className="w-4 h-4 text-slate-950" />}
                      {current && <span className="w-2.5 h-2.5 rounded-full bg-brand-400 animate-pulse" />}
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
              <div className="mt-4 space-y-3">
                <p className="text-sm text-slate-300">
                  Please pay <span className="font-bold text-white">{money(order.total)}</span> via {order.paymentMethodName}.
                </p>
                <PaymentInstructions title="How to pay" text={order.paymentInstructions} image={order.paymentImage} />
              </div>
            )}
          </div>
        ) : (
          <div className="px-5 py-6">
            <div className="flex items-start gap-3 bg-rose-500/10 border border-rose-500/20 rounded-xl px-4 py-4">
              <XCircle className="w-5 h-5 text-rose-400 shrink-0" />
              <div>
                <p className="text-sm font-bold text-rose-300">
                  {ended.title}
                </p>
                <p className="text-sm text-slate-400 mt-0.5">
                  {ended.text}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Details */}
      <div className="bg-slate-900 border border-white/10 rounded-2xl p-5 space-y-4">
        <h2 className="text-sm font-bold text-white uppercase tracking-wider">Order Details</h2>
        {order.items.map((item, i) => (
          <div key={i} className="flex justify-between text-sm">
            <span className="text-slate-300 min-w-0">
              {item.gameTitle}: {item.denominationName} × {item.quantity}
              <span className="block text-xs text-slate-500 break-all">
                {[item.userId && `ID: ${item.userId}`, item.serverId && `Server ${item.serverId}`].filter(Boolean).join(' · ')}
              </span>
            </span>
            <span className="text-white font-semibold">{money(item.price * item.quantity)}</span>
          </div>
        ))}
        <div className="border-t border-white/5 pt-3 space-y-2 text-sm">
          <div className="flex justify-between"><span className="text-slate-400">Subtotal</span><span className="text-white">{money(order.subtotal)}</span></div>
          <div className="flex justify-between"><span className="text-slate-400">Payment fee</span><span className="text-white">{money(order.fee)}</span></div>
          {order.discount > 0 && (
            <div className="flex justify-between text-green-400">
              <span>Discount ({order.promoCode})</span><span>−{money(order.discount)}</span>
            </div>
          )}
          <div className="flex justify-between border-t border-white/5 pt-2.5">
            <span className="text-slate-300 font-bold">Total</span>
            <span className="text-lg font-black text-brand-400">{money(order.total)}</span>
          </div>
        </div>
        <div className="border-t border-white/5 pt-3 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-sm">
          <p className="text-slate-400">Email: <span className="text-white">{order.contactEmail}</span></p>
          <p className="text-slate-400">Payment: <span className="text-white">{order.paymentMethodName}</span></p>
          <p className="text-slate-400">Placed: <span className="text-white">{formatDateTime(order.createdAt)}</span></p>
        </div>
      </div>

      {repeatable.length > 0 && (
        <button
          onClick={() =>
            repeatable.forEach((item) =>
              addItem({
                gameId: item.gameId!,
                gameTitle: item.gameTitle,
                gameIcon: item.gameIcon,
                denominationId: item.denominationId!,
                denominationName: item.denominationName,
                quantity: item.quantity,
                price: item.price,
                userId: item.userId ?? '',
                serverId: item.serverId ?? undefined,
              })
            )
          }
          className="w-full bg-white/5 hover:bg-white/10 border border-white/10 text-white text-sm font-bold py-3 rounded-xl transition-colors"
        >
          Order Again
        </button>
      )}
    </div>
  );
}
