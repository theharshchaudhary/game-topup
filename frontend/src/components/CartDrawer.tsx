import { useCart } from '@/lib/cart-context';
import { formatCurrency } from '@/lib/format';
import { X, Trash2, Plus, Minus, ShoppingCart } from 'lucide-react';

export function CartDrawer() {
  const { items, isOpen, setOpen, removeItem, updateQuantity, subtotal } = useCart();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm" onClick={() => setOpen(false)} />
      <div className="absolute right-0 top-0 bottom-0 w-full max-w-md bg-slate-900 border-l border-white/10 flex flex-col shadow-2xl animate-[slideIn_0.2s_ease-out]">
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/5">
          <h2 className="flex items-center gap-2 text-base font-bold text-white">
            <ShoppingCart className="w-4.5 h-4.5 text-emerald-400" />
            Your Cart
            <span className="text-xs font-semibold text-slate-400">({items.length} {items.length === 1 ? 'item' : 'items'})</span>
          </h2>
          <button onClick={() => setOpen(false)} className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {items.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center px-6 text-center">
            <span className="w-16 h-16 rounded-2xl bg-slate-800 flex items-center justify-center mb-4">
              <ShoppingCart className="w-8 h-8 text-slate-600" />
            </span>
            <p className="text-white font-bold">Your cart is empty</p>
            <p className="text-sm text-slate-400 mt-1">Browse games and add a top up package.</p>
            <a
              href="#/games"
              onClick={() => setOpen(false)}
              className="mt-6 inline-flex bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-bold px-6 py-2.5 rounded-xl transition-colors text-sm"
            >
              Browse Games
            </a>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
              {items.map((item) => (
                <div key={item.id} className="bg-slate-950/50 border border-white/5 rounded-xl p-3.5 flex gap-3">
                  <img src={item.gameIcon} alt="" className="w-12 h-12 rounded-lg object-cover shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-white truncate">{item.gameTitle}</p>
                        <p className="text-xs text-slate-400 truncate">{item.denominationName}</p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          ID: {item.userId}{item.serverId ? ` · Server ${item.serverId}` : ''}
                        </p>
                      </div>
                      <button
                        onClick={() => removeItem(item.id)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="flex items-center justify-between mt-2.5">
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => updateQuantity(item.id, item.quantity - 1)}
                          className="w-6 h-6 rounded-md bg-slate-800 border border-white/10 text-slate-300 hover:text-white flex items-center justify-center"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="text-xs font-bold text-white w-6 text-center">{item.quantity}</span>
                        <button
                          onClick={() => updateQuantity(item.id, item.quantity + 1)}
                          className="w-6 h-6 rounded-md bg-slate-800 border border-white/10 text-slate-300 hover:text-white flex items-center justify-center"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      <p className="text-sm font-bold text-emerald-400">{formatCurrency(item.price * item.quantity)}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t border-white/5 px-5 py-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-400">Subtotal</span>
                <span className="text-lg font-black text-white">{formatCurrency(subtotal)}</span>
              </div>
              <p className="text-[11px] text-slate-500">Fees and discounts are calculated at checkout.</p>
              <a
                href="#/checkout"
                onClick={() => setOpen(false)}
                className="block w-full text-center bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-bold py-3 rounded-xl transition-colors"
              >
                Proceed to Checkout
              </a>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
