import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useCart } from '@/lib/cart-context';
import { formatCurrency, uid } from '@/lib/format';
import type { Game, Denomination } from '@/lib/types';
import { ShoppingCart, Check, Star, Users, ChevronRight, ShieldCheck, Timer, Info } from 'lucide-react';

export default function GameDetailPage({ slug }: { slug: string }) {
  const [game, setGame] = useState<Game | null>(null);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Denomination | null>(null);
  const [userId, setUserId] = useState('');
  const [serverId, setServerId] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState('');
  const { addItem } = useCart();

  useEffect(() => {
    window.scrollTo(0, 0);
    api.getGame(slug).then((g) => {
      setGame(g ?? null);
      setLoading(false);
    });
  }, [slug]);

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-10 animate-pulse">
        <div className="h-64 rounded-3xl bg-slate-800" />
        <div className="h-6 bg-slate-800 rounded w-1/3 mt-6" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-6">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-24 bg-slate-800 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  if (!game) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-24 text-center">
        <h1 className="text-2xl font-bold text-white">Game not found</h1>
        <p className="text-slate-400 mt-2">This game may have been removed or is temporarily unavailable.</p>
        <a href="#/games" className="inline-block mt-6 text-emerald-400 font-semibold hover:text-emerald-300">
          ← Browse all games
        </a>
      </div>
    );
  }

  const activeDenoms = game.denominations.filter((d) => d.active);

  const handleAddToCart = () => {
    if (!selected) {
      setError('Please select a top up package first.');
      return;
    }
    if (game.requiresUserId && !userId.trim()) {
      setError('Please enter your Player ID.');
      return;
    }
    if (game.requiresServerId && !serverId) {
      setError('Please select your server / region.');
      return;
    }
    setError('');
    addItem({
      gameId: game.id,
      gameTitle: game.title,
      gameIcon: game.iconImage,
      denominationId: selected.id,
      denominationName: selected.name,
      quantity,
      price: selected.price,
      userId: userId.trim(),
      serverId: game.requiresServerId ? serverId : undefined,
    });
    setSelected(null);
    setQuantity(1);
  };

  return (
    <div className="pb-10">
      {/* Banner */}
      <div className="relative h-52 sm:h-72 overflow-hidden">
        <img src={game.bannerImage} alt={game.title} className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/50 to-slate-950/20" />
        <div className="absolute bottom-0 left-0 right-0">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 pb-6 flex items-end gap-4">
            <img
              src={game.iconImage}
              alt=""
              className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border-2 border-white/20 shadow-xl"
            />
            <div className="pb-1">
              <h1 className="text-xl sm:text-3xl font-black text-white drop-shadow">{game.title}</h1>
              <p className="text-slate-300 text-sm mt-1 flex items-center gap-3">
                <span>{game.publisher}</span>
                <span className="flex items-center gap-1"><Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />{game.ratings.toFixed(1)}</span>
                <span className="flex items-center gap-1"><Users className="w-3.5 h-3.5 text-cyan-400" />{game.playersOnline}</span>
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 mt-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main column */}
        <div className="lg:col-span-2">
          <div className="flex items-center gap-2 text-sm font-bold text-white mb-4">
            <span className="w-7 h-7 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center text-xs font-black">1</span>
            Select {game.currencyName}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {activeDenoms.map((d) => {
              const isSelected = selected?.id === d.id;
              return (
                <button
                  key={d.id}
                  onClick={() => { setSelected(d); setError(''); }}
                  className={`relative rounded-xl border p-3.5 text-left transition-all duration-200 ${
                    isSelected
                      ? 'border-emerald-400 bg-emerald-500/10 ring-2 ring-emerald-400/30'
                      : 'border-white/10 bg-slate-900 hover:border-emerald-500/40 hover:bg-slate-800/60'
                  }`}
                >
                  {d.badge && (
                    <span className="absolute -top-2 left-3 px-2 py-0.5 rounded-full bg-amber-400 text-amber-950 text-[9px] font-black uppercase tracking-wide">
                      {d.badge}
                    </span>
                  )}
                  <div className="flex items-center justify-between">
                    <span className="text-lg">{game.currencyIcon}</span>
                    {isSelected && (
                      <span className="w-5 h-5 rounded-full bg-emerald-400 flex items-center justify-center">
                        <Check className="w-3 h-3 text-slate-950" strokeWidth={3} />
                      </span>
                    )}
                  </div>
                  <p className="text-sm font-bold text-white mt-2 leading-tight">{d.name}</p>
                  {d.bonus && <p className="text-[11px] font-semibold text-emerald-400 mt-0.5">{d.bonus}</p>}
                  <p className="text-xs text-slate-400 mt-2 font-semibold">{formatCurrency(d.price)}</p>
                </button>
              );
            })}
          </div>

          {game.requiresUserId && (
            <>
              <div className="flex items-center gap-2 text-sm font-bold text-white mt-8 mb-4">
                <span className="w-7 h-7 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center text-xs font-black">2</span>
                Enter account details
              </div>
              <div className={`grid gap-3 ${game.requiresServerId ? 'sm:grid-cols-2' : ''}`}>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">Player ID</label>
                  <input
                    value={userId}
                    onChange={(e) => setUserId(e.target.value.replace(/[^0-9]/g, ''))}
                    placeholder="e.g. 12345678"
                    inputMode="numeric"
                    className="w-full bg-slate-900 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500/50 focus:ring-2 focus:ring-emerald-500/15 transition"
                  />
                </div>
                {game.requiresServerId && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">Server / Region</label>
                    <select
                      value={serverId}
                      onChange={(e) => setServerId(e.target.value)}
                      className="w-full bg-slate-900 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-emerald-500/50 cursor-pointer"
                    >
                      <option value="">Select server…</option>
                      {game.serverOptions?.map((s) => (
                        <option key={s} value={s}>Server {s}</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
              <div className="flex items-start gap-2 mt-3 text-xs text-slate-400 bg-slate-900/60 border border-white/5 rounded-xl px-3.5 py-3">
                <Info className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                <span>
                  Your Player ID can be found in the in-game profile screen. We never ask for your password or login
                  credentials.
                </span>
              </div>
            </>
          )}
        </div>

        {/* Order summary sidebar */}
        <div className="lg:sticky lg:top-24 self-start">
          <div className="bg-slate-900 border border-white/10 rounded-2xl p-5">
            <h3 className="text-sm font-bold text-white">Order Summary</h3>
            {selected ? (
              <div className="mt-4 space-y-3">
                <div className="flex items-center gap-3 bg-slate-950/60 rounded-xl p-3 border border-white/5">
                  <span className="w-10 h-10 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-lg">
                    {game.currencyIcon}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-white truncate">{selected.name}</p>
                    {selected.bonus && <p className="text-[11px] text-emerald-400 font-semibold">{selected.bonus}</p>}
                  </div>
                  <p className="text-sm font-bold text-emerald-400">{formatCurrency(selected.price)}</p>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">Quantity</label>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setQuantity(Math.max(1, quantity - 1))}
                      className="w-9 h-9 rounded-lg bg-slate-800 border border-white/10 text-white font-bold hover:bg-slate-700 transition-colors"
                    >
                      −
                    </button>
                    <span className="flex-1 text-center text-sm font-bold text-white">{quantity}</span>
                    <button
                      onClick={() => setQuantity(Math.min(99, quantity + 1))}
                      className="w-9 h-9 rounded-lg bg-slate-800 border border-white/10 text-white font-bold hover:bg-slate-700 transition-colors"
                    >
                      +
                    </button>
                  </div>
                </div>
                <div className="border-t border-white/5 pt-3 flex items-center justify-between">
                  <span className="text-sm text-slate-400">Subtotal</span>
                  <span className="text-lg font-black text-white">{formatCurrency(selected.price * quantity)}</span>
                </div>
              </div>
            ) : (
              <p className="mt-4 text-sm text-slate-500 leading-relaxed">
                Select a {game.currencyName.toLowerCase()} package above to see your order summary here.
              </p>
            )}

            {error && (
              <p className="mt-4 text-sm text-rose-300 bg-rose-500/10 border border-rose-500/20 rounded-lg px-3 py-2">
                {error}
              </p>
            )}

            <button
              onClick={handleAddToCart}
              disabled={!selected}
              className={`mt-5 w-full flex items-center justify-center gap-2 font-bold py-3.5 rounded-xl transition-all ${
                selected
                  ? 'bg-emerald-400 hover:bg-emerald-300 text-slate-950 active:scale-[0.98]'
                  : 'bg-slate-800 text-slate-500 cursor-not-allowed'
              }`}
            >
              <ShoppingCart className="w-4 h-4" />
              Add to Cart
            </button>

            <div className="mt-4 space-y-2">
              <p className="flex items-center gap-2 text-xs text-slate-400">
                <Timer className="w-3.5 h-3.5 text-emerald-400" /> Delivery in under 30 seconds
              </p>
              <p className="flex items-center gap-2 text-xs text-slate-400">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> Safe — no password needed
              </p>
            </div>
          </div>

          <div className="mt-4 bg-slate-900/60 border border-white/5 rounded-2xl p-5">
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">About this game</h4>
            <p className="text-sm text-slate-400 mt-2 leading-relaxed">{game.description}</p>
            <a href="#/games" className="mt-3 inline-flex items-center text-xs font-semibold text-emerald-400 hover:text-emerald-300">
              Browse more games <ChevronRight className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
