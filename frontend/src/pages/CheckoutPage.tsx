import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { api } from '@/lib/api';
import { useCart } from '@/lib/cart-context';
import { formatCurrency } from '@/lib/format';
import type { Order, PaymentMethod } from '@/lib/types';
import { Tag, Check, ChevronRight, ArrowLeft, Loader2, CreditCard, Smartphone, QrCode, Building2, Store } from 'lucide-react';

const CATEGORY_ICONS: Record<string, typeof CreditCard> = {
  'E-Wallet': Smartphone,
  'Virtual Account': Building2,
  QRIS: QrCode,
  'Convenience Store': Store,
  Card: CreditCard,
  Credit: CreditCard,
};

export default function CheckoutPage() {
  const { items, subtotal, clear } = useCart();
  const [payments, setPayments] = useState<PaymentMethod[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPayment, setSelectedPayment] = useState<string>('');
  const [email, setEmail] = useState('');
  const [promoInput, setPromoInput] = useState('');
  const [promo, setPromo] = useState<{ code: string; discount: number } | null>(null);
  const [promoMsg, setPromoMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [promoLoading, setPromoLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [order, setOrder] = useState<Order | null>(null);

  useEffect(() => {
    api.listPaymentMethods().then((p) => {
      setPayments(p);
      setLoading(false);
    });
  }, []);

  const grouped = useMemo(() => {
    const map = new Map<string, PaymentMethod[]>();
    for (const p of payments) {
      const list = map.get(p.category) ?? [];
      list.push(p);
      map.set(p.category, list);
    }
    return [...map.entries()];
  }, [payments]);

  const selectedPm = payments.find((p) => p.id === selectedPayment);
  const fee = selectedPm ? selectedPm.feeFlat + Math.round((subtotal * selectedPm.feePercent) / 100) : 0;
  const discount = promo?.discount ?? 0;
  const total = subtotal + fee - discount;

  const applyPromo = async () => {
    if (!promoInput.trim()) return;
    setPromoLoading(true);
    setPromoMsg(null);
    const res = await api.validatePromo(promoInput.trim(), subtotal);
    setPromoMsg({ ok: res.valid, text: res.message });
    if (res.valid && res.promo) {
      setPromo({ code: res.promo.code, discount: res.discount });
    } else {
      setPromo(null);
    }
    setPromoLoading(false);
  };

  const placeOrder = async (e: FormEvent) => {
    e.preventDefault();
    if (items.length === 0) return;
    if (!selectedPayment) {
      setError('Please select a payment method.');
      return;
    }
    if (!email.trim() || !/^\S+@\S+\.\S+$/.test(email)) {
      setError('Please enter a valid contact email.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const created = await api.createOrder({
        items: items.map((i) => ({
          denominationId: i.denominationId,
          gameId: i.gameId,
          quantity: i.quantity,
          userId: i.userId,
          serverId: i.serverId,
        })),
        paymentMethodId: selectedPayment,
        contactEmail: email.trim(),
        promoCode: promo?.code,
      });
      setOrder(created);
      clear();
      window.scrollTo(0, 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to place order. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  // ---- Success screen ----
  if (order) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16">
        <div className="text-center">
          <span className="inline-flex w-16 h-16 rounded-full bg-emerald-500/15 border-2 border-emerald-500/40 items-center justify-center mb-4">
            <Check className="w-8 h-8 text-emerald-400" strokeWidth={2.5} />
          </span>
          <h1 className="text-2xl font-black text-white">Order placed successfully!</h1>
          <p className="text-sm text-slate-400 mt-2">
            Complete your payment and your credits will be delivered automatically.
          </p>
        </div>

        <div className="mt-8 bg-slate-900 border border-white/10 rounded-2xl overflow-hidden">
          <div className="bg-slate-950/60 px-5 py-4 flex items-center justify-between border-b border-white/5">
            <span className="text-xs text-slate-400 uppercase tracking-wider font-bold">Order Reference</span>
            <span className="text-lg font-black text-emerald-400">{order.reference}</span>
          </div>
          <div className="px-5 py-4 space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-slate-400">Payment method</span>
              <span className="text-white font-semibold">{order.paymentMethodName}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-400">Status</span>
              <span className="px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs font-bold uppercase">
                Awaiting payment
              </span>
            </div>
            {order.items.map((item, i) => (
              <div key={i} className="flex justify-between text-sm border-t border-white/5 pt-3">
                <span className="text-slate-300">{item.denominationName} × {item.quantity}</span>
                <span className="text-white font-semibold">{formatCurrency(item.price * item.quantity)}</span>
              </div>
            ))}
            <div className="border-t border-white/5 pt-3 flex justify-between">
              <span className="text-sm text-slate-400">Total due</span>
              <span className="text-lg font-black text-white">{formatCurrency(order.total)}</span>
            </div>
          </div>
        </div>

        {selectedPm && (
          <div className="mt-4 bg-cyan-500/5 border border-cyan-500/20 rounded-2xl px-5 py-4">
            <p className="text-xs font-bold text-cyan-300 uppercase tracking-wider mb-1">Next step</p>
            <p className="text-sm text-slate-300 leading-relaxed">{selectedPm.instructions}</p>
          </div>
        )}

        <div className="mt-6 flex flex-col sm:flex-row gap-3">
          <a
            href={`#/order/${order.reference}`}
            className="flex-1 text-center bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-bold py-3 rounded-xl transition-colors"
          >
            View Order Status
          </a>
          <a
            href="#/games"
            className="flex-1 text-center bg-white/5 hover:bg-white/10 border border-white/10 text-white font-semibold py-3 rounded-xl transition-colors"
          >
            Continue Shopping
          </a>
        </div>
      </div>
    );
  }

  // ---- Empty cart ----
  if (items.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-24 text-center">
        <h1 className="text-2xl font-bold text-white">Your cart is empty</h1>
        <p className="text-slate-400 mt-2">Add a top up package before checking out.</p>
        <a
          href="#/games"
          className="inline-block mt-6 bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-bold px-6 py-3 rounded-xl transition-colors"
        >
          Browse Games
        </a>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <a href="#/games" className="inline-flex items-center gap-1 text-sm text-slate-400 hover:text-white transition-colors mb-6">
        <ArrowLeft className="w-4 h-4" /> Continue shopping
      </a>
      <h1 className="text-3xl font-black text-white">Checkout</h1>
      <p className="text-slate-400 text-sm mt-1.5">Review your order and complete payment.</p>

      <form onSubmit={placeOrder} className="grid grid-cols-1 lg:grid-cols-5 gap-8 mt-8">
        {/* Left: items + payment */}
        <div className="lg:col-span-3 space-y-6">
          {/* Order items */}
          <section className="bg-slate-900 border border-white/10 rounded-2xl p-5">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider mb-4">Your Items</h2>
            <div className="space-y-3">
              {items.map((item) => (
                <div key={item.id} className="flex items-center gap-3 bg-slate-950/50 rounded-xl p-3 border border-white/5">
                  <img src={item.gameIcon} alt="" className="w-11 h-11 rounded-lg object-cover" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-white truncate">{item.gameTitle}</p>
                    <p className="text-xs text-slate-400">{item.denominationName} × {item.quantity}</p>
                    <p className="text-[11px] text-slate-500">ID: {item.userId}{item.serverId ? ` · Server ${item.serverId}` : ''}</p>
                  </div>
                  <p className="text-sm font-bold text-white shrink-0">{formatCurrency(item.price * item.quantity)}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Payment methods */}
          <section className="bg-slate-900 border border-white/10 rounded-2xl p-5">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider mb-4">Payment Method</h2>
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-6 h-6 text-emerald-400 animate-spin" />
              </div>
            ) : (
              <div className="space-y-5">
                {grouped.map(([category, methods]) => {
                  const Icon = CATEGORY_ICONS[category] ?? CreditCard;
                  return (
                    <div key={category}>
                      <p className="flex items-center gap-2 text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                        <Icon className="w-3.5 h-3.5" /> {category}
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {methods.map((pm) => {
                          const isSelected = selectedPayment === pm.id;
                          return (
                            <button
                              key={pm.id}
                              type="button"
                              onClick={() => setSelectedPayment(pm.id)}
                              className={`relative rounded-xl border px-3.5 py-3 text-left transition-all ${
                                isSelected
                                  ? 'border-emerald-400 bg-emerald-500/10 ring-2 ring-emerald-400/30'
                                  : 'border-white/10 bg-slate-950/50 hover:border-emerald-500/40'
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <span className="text-sm font-bold text-white">{pm.name}</span>
                                {isSelected && <Check className="w-4 h-4 text-emerald-400" strokeWidth={3} />}
                              </div>
                              <p className="text-[11px] text-slate-400 mt-0.5">
                                {pm.feePercent > 0 ? `${pm.feePercent}% fee` : pm.feeFlat > 0 ? formatCurrency(pm.feeFlat) + ' fee' : 'No fee'}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            {selectedPm && (
              <p className="mt-4 text-xs text-slate-400 bg-slate-950/60 border border-white/5 rounded-lg px-3.5 py-3 leading-relaxed">
                {selectedPm.instructions}
              </p>
            )}
          </section>
        </div>

        {/* Right: summary */}
        <div className="lg:col-span-2">
          <div className="lg:sticky lg:top-24 bg-slate-900 border border-white/10 rounded-2xl p-5 space-y-5">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider">Order Summary</h2>

            {/* Contact */}
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                Contact Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@email.com"
                className="w-full bg-slate-950 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500/50 focus:ring-2 focus:ring-emerald-500/15 transition"
              />
              <p className="text-[11px] text-slate-500 mt-1">Receipt and delivery updates will be sent here.</p>
            </div>

            {/* Promo */}
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                Promo Code
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Tag className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500" />
                  <input
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                    placeholder="e.g. WELCOME10"
                    className="w-full bg-slate-950 border border-white/10 rounded-xl pl-9 pr-3 py-2.5 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500/50 transition"
                  />
                </div>
                <button
                  type="button"
                  onClick={applyPromo}
                  disabled={promoLoading}
                  className="bg-slate-800 hover:bg-slate-700 border border-white/10 text-white text-sm font-bold px-4 rounded-xl transition-colors disabled:opacity-50"
                >
                  {promoLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Apply'}
                </button>
              </div>
              {promoMsg && (
                <p className={`text-xs mt-1.5 ${promoMsg.ok ? 'text-emerald-400' : 'text-rose-400'}`}>{promoMsg.text}</p>
              )}
              <p className="text-[11px] text-slate-600 mt-1.5">Try code WELCOME10 for 10% off.</p>
            </div>

            {/* Totals */}
            <div className="border-t border-white/5 pt-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-400">Subtotal</span>
                <span className="text-white font-semibold">{formatCurrency(subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Payment fee</span>
                <span className="text-white font-semibold">{selectedPm ? formatCurrency(fee) : '—'}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-emerald-400">
                  <span>Discount {promo ? `(${promo.code})` : ''}</span>
                  <span className="font-semibold">−{formatCurrency(discount)}</span>
                </div>
              )}
              <div className="border-t border-white/5 pt-3 flex justify-between items-center">
                <span className="text-slate-300 font-bold">Total</span>
                <span className="text-2xl font-black text-emerald-400">{formatCurrency(total)}</span>
              </div>
            </div>

            {error && (
              <p className="text-sm text-rose-300 bg-rose-500/10 border border-rose-500/20 rounded-lg px-3 py-2">{error}</p>
            )}

            <button
              type="submit"
              disabled={submitting || !selectedPayment}
              className={`w-full flex items-center justify-center gap-2 font-bold py-3.5 rounded-xl transition-all ${
                submitting || !selectedPayment
                  ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  : 'bg-emerald-400 hover:bg-emerald-300 text-slate-950 active:scale-[0.98]'
              }`}
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Processing…
                </>
              ) : (
                <>
                  Pay {formatCurrency(total)} <ChevronRight className="w-4 h-4" />
                </>
              )}
            </button>
            <p className="text-center text-[11px] text-slate-500">
              By paying, you agree to our terms of service and refund policy.
            </p>
          </div>
        </div>
      </form>
    </div>
  );
}
