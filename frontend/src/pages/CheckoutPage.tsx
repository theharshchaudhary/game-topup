import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { api, ApiError, assetUrl, errorMessage } from '@/lib/api';
import { useCart } from '@/lib/cart-context';
import { feeLabel } from '@/lib/format';
import { iconFor } from '@/lib/icons';
import { useSettings } from '@/lib/settings-context';
import { useLoad } from '@/lib/use-load';
import type { Order, PaymentMethod } from '@/lib/types';
import { InlineLinks } from '@/components/InlineLinks';
import { PaymentInstructions } from '@/components/PaymentInstructions';
import { LoadError } from '@/components/feedback';
import { Tag, Check, ChevronRight, ArrowLeft, Loader2, CreditCard, Trash2 } from 'lucide-react';

export default function CheckoutPage() {
  const { items, subtotal, clear, removeItem, updatePrices } = useCart();
  const { settings, money } = useSettings();
  const { checkout } = settings;
  const { data: payments, error: paymentsError, loading, reload: reloadPayments } = useLoad(api.listPaymentMethods);
  const [selectedPayment, setSelectedPayment] = useState('');
  const [email, setEmail] = useState('');
  const [promoInput, setPromoInput] = useState('');
  const [promoCode, setPromoCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [order, setOrder] = useState<Order | null>(null);

  const lines = items.map((i) => ({
    gameId: i.gameId,
    denominationId: i.denominationId,
    quantity: i.quantity,
    userId: i.userId,
    serverId: i.serverId,
  }));

  // The server prices the cart, so what is shown is what will be charged.
  const {
    data: quote,
    error: quoteError,
    loading: quoting,
    reload: refreshQuote,
  } = useLoad(async () => {
    if (lines.length === 0) return null;
    return api.quote({ items: lines, paymentMethodId: selectedPayment || undefined, promoCode: promoCode || undefined });
  }, JSON.stringify([lines, selectedPayment, promoCode]));

  useEffect(() => {
    if (quote) updatePrices(new Map(quote.items.map((i) => [i.denominationId, i.price])));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quote]);

  const grouped = useMemo(() => {
    const map = new Map<string, PaymentMethod[]>(checkout.paymentCategories.map((c) => [c.name, []]));
    for (const p of payments ?? []) map.set(p.category, [...(map.get(p.category) ?? []), p]);
    return [...map.entries()].filter(([, methods]) => methods.length > 0);
  }, [payments, checkout.paymentCategories]);

  const selectedPm = payments?.find((p) => p.id === selectedPayment);
  const ready = quote !== null && !quoteError && !quoting && !submitting && selectedPm !== undefined;

  const placeOrder = async (e: FormEvent) => {
    e.preventDefault();
    if (!ready || !quote) return;
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError('Please enter a valid contact email.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const created = await api.createOrder({
        items: lines,
        paymentMethodId: selectedPayment,
        contactEmail: email.trim(),
        promoCode: quote.promoCode ?? undefined,
        expectedTotal: quote.total,
      });
      setOrder(created);
      clear();
      window.scrollTo(0, 0);
    } catch (err) {
      setError(errorMessage(err));
      if (err instanceof ApiError && err.status === 422) {
        refreshQuote();
        reloadPayments();
      }
    } finally {
      setSubmitting(false);
    }
  };

  // ---- Success screen ----
  if (order) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16">
        <div className="text-center">
          <span className="inline-flex w-16 h-16 rounded-full bg-brand-500/15 border-2 border-brand-500/40 items-center justify-center mb-4">
            <Check className="w-8 h-8 text-brand-400" strokeWidth={2.5} />
          </span>
          <h1 className="text-2xl font-black text-white">{checkout.successTitle}</h1>
          <p className="text-sm text-slate-400 mt-2">
            {checkout.successText}
          </p>
        </div>

        <div className="mt-8 bg-slate-900 border border-white/10 rounded-2xl overflow-hidden">
          <div className="bg-slate-950/60 px-5 py-4 flex items-center justify-between border-b border-white/5">
            <span className="text-xs text-slate-400 uppercase tracking-wider font-bold">Order Reference</span>
            <span className="text-lg font-black text-brand-400">{order.reference}</span>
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
                <span className="text-slate-300">{item.gameTitle}: {item.denominationName} × {item.quantity}</span>
                <span className="text-white font-semibold">{money(item.price * item.quantity)}</span>
              </div>
            ))}
            <div className="border-t border-white/5 pt-3 flex justify-between">
              <span className="text-sm text-slate-400">Total due</span>
              <span className="text-lg font-black text-white">{money(order.total)}</span>
            </div>
          </div>
        </div>

        <div className="mt-4">
          <PaymentInstructions title="How to pay" text={order.paymentInstructions} image={order.paymentImage} />
        </div>
        <p className="mt-4 text-sm text-slate-400 text-center">Save your order reference. You need it to track this order.</p>

        <div className="mt-6 flex flex-col sm:flex-row gap-3">
          <a
            href={`/order/${order.reference}`}
            className="flex-1 text-center bg-brand-400 hover:bg-brand-300 text-brand-950 font-bold py-3 rounded-xl transition-colors"
          >
            View Order Status
          </a>
          <a
            href="/games"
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
          href="/games"
          className="inline-block mt-6 bg-brand-400 hover:bg-brand-300 text-brand-950 font-bold px-6 py-3 rounded-xl transition-colors"
        >
          Browse Games
        </a>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <a href="/games" className="inline-flex items-center gap-1 text-sm text-slate-400 hover:text-white transition-colors mb-6">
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
                  <img src={assetUrl(item.gameIcon)} alt="" className="w-11 h-11 rounded-lg object-cover" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-white truncate">{item.gameTitle}</p>
                    <p className="text-xs text-slate-400">{item.denominationName} × {item.quantity}</p>
                    <p className="text-[11px] text-slate-500">{[item.userId && `ID: ${item.userId}`, item.serverId && `Server ${item.serverId}`].filter(Boolean).join(' · ')}</p>
                  </div>
                  <p className="text-sm font-bold text-white shrink-0">{money(item.price * item.quantity)}</p>
                  <button
                    type="button"
                    onClick={() => removeItem(item.id)}
                    aria-label={`Remove ${item.denominationName}`}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* Payment methods */}
          <section className="bg-slate-900 border border-white/10 rounded-2xl p-5">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider mb-4">Payment Method</h2>
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-6 h-6 text-brand-400 animate-spin" />
              </div>
            ) : paymentsError ? (
              <LoadError message={paymentsError} onRetry={reloadPayments} />
            ) : grouped.length === 0 ? (
              <p className="text-sm text-slate-400">No payment methods are available right now. Please contact support.</p>
            ) : (
              <div className="space-y-5">
                {grouped.map(([category, methods]) => {
                  const Icon = iconFor(checkout.paymentCategories.find((c) => c.name === category)?.icon, CreditCard);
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
                              aria-pressed={isSelected}
                              className={`relative rounded-xl border px-3.5 py-3 text-left transition-all ${
                                isSelected
                                  ? 'border-brand-400 bg-brand-500/10 ring-2 ring-brand-400/30'
                                  : 'border-white/10 bg-slate-950/50 hover:border-brand-500/40'
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <span className="text-sm font-bold text-white">{pm.name}</span>
                                {isSelected && <Check className="w-4 h-4 text-brand-400" strokeWidth={3} />}
                              </div>
                              <p className="text-[11px] text-slate-400 mt-0.5">
                                {feeLabel(pm, money) ? `${feeLabel(pm, money)} fee` : 'No fee'}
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
            {selectedPm?.instructions && (
              <p className="mt-4 text-xs text-slate-400 bg-slate-950/60 border border-white/5 rounded-lg px-3.5 py-3 leading-relaxed whitespace-pre-line">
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
              <label htmlFor="email" className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                Contact Email
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@email.com"
                className="w-full bg-slate-950 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-brand-500/50 focus:ring-2 focus:ring-brand-500/15 transition"
              />
              <p className="text-[11px] text-slate-500 mt-1">We use this to contact you about your order.</p>
            </div>

            {/* Promo */}
            <div>
              <label htmlFor="promo" className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                Promo Code
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Tag className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500" />
                  <input
                    id="promo"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                    onKeyDown={(e) => {
                      if (e.key !== 'Enter') return;
                      e.preventDefault();
                      setPromoCode(promoInput.trim());
                    }}
                    maxLength={40}
                    autoComplete="off"
                    className="w-full bg-slate-950 border border-white/10 rounded-xl pl-9 pr-3 py-2.5 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-brand-500/50 transition"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setPromoCode(promoInput.trim())}
                  className="bg-slate-800 hover:bg-slate-700 border border-white/10 text-white text-sm font-bold px-4 rounded-xl transition-colors disabled:opacity-50"
                >
                  Apply
                </button>
              </div>
              {promoCode && quote?.promoError && <p role="alert" className="text-xs mt-1.5 text-rose-400">{quote.promoError}</p>}
              {promoCode && quote?.promoCode && <p className="text-xs mt-1.5 text-green-400">Promo {quote.promoCode} applied!</p>}
              {checkout.promoHint && <p className="text-[11px] text-slate-500 mt-1.5">{checkout.promoHint}</p>}
            </div>

            {/* Totals */}
            <div className="border-t border-white/5 pt-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-400">Subtotal</span>
                <span className="text-white font-semibold">{money(quote?.subtotal ?? subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Payment fee</span>
                <span className="text-white font-semibold">{selectedPm && quote ? money(quote.fee) : '—'}</span>
              </div>
              {quote && quote.discount > 0 && (
                <div className="flex justify-between text-green-400">
                  <span>Discount ({quote.promoCode})</span>
                  <span className="font-semibold">−{money(quote.discount)}</span>
                </div>
              )}
              <div className="border-t border-white/5 pt-3 flex justify-between items-center">
                <span className="text-slate-300 font-bold">Total</span>
                <span className="text-2xl font-black text-brand-400">{money(quote?.total ?? subtotal)}</span>
              </div>
            </div>

            {(error || quoteError) && (
              <p role="alert" className="text-sm text-rose-300 bg-rose-500/10 border border-rose-500/20 rounded-lg px-3 py-2">{error || quoteError}</p>
            )}

            <button
              type="submit"
              disabled={!ready}
              className={`w-full flex items-center justify-center gap-2 font-bold py-3.5 rounded-xl transition-all ${
                !ready
                  ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  : 'bg-brand-400 hover:bg-brand-300 text-brand-950 active:scale-[0.98]'
              }`}
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Processing…
                </>
              ) : (
                <>
                  Place order: {money(quote?.total ?? subtotal)} <ChevronRight className="w-4 h-4" />
                </>
              )}
            </button>
            {checkout.termsText && (
              <p className="text-center text-[11px] text-slate-500">
                <InlineLinks text={checkout.termsText} />
              </p>
            )}
          </div>
        </div>
      </form>
    </div>
  );
}
