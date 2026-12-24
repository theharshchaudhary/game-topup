import { useState } from 'react';
import { api, ApiError, assetUrl } from '@/lib/api';
import { useCart } from '@/lib/cart-context';
import { useSettings } from '@/lib/settings-context';
import { useLoad } from '@/lib/use-load';
import type { Denomination } from '@/lib/types';
import { LoadError } from '@/components/feedback';
import NotFoundPage from '@/pages/NotFoundPage';
import { ShoppingCart, Check, Star, Users, ChevronRight, ShieldCheck, Info } from 'lucide-react';

const ID_PATTERNS = { numeric: /^\d+$/, alphanumeric: /^[\p{L}\p{N}]+$/u, any: /\S/ };

const fieldClass =
  'w-full bg-slate-900 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-brand-500/50 focus:ring-2 focus:ring-brand-500/15 transition';

export default function GameDetailPage({ slug }: { slug: string }) {
  const { settings, money } = useSettings();
  const { maxQuantity, gameNotes } = settings.catalog;
  const [selected, setSelected] = useState<Denomination | null>(null);
  const [userId, setUserId] = useState('');
  const [serverId, setServerId] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState('');
  const { addItem } = useCart();

  const { data: game, error: loadError, loading, reload } = useLoad(() =>
    api.getGame(slug).catch((e) => {
      if (e instanceof ApiError && e.status === 404) return null;
      throw e;
    })
  );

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

  if (loadError) return <LoadError message={loadError} onRetry={reload} />;
  if (!game) {
    return <NotFoundPage title="Game not found" text="This game may have been removed or is temporarily unavailable." />;
  }

  const needsAccount = game.requiresUserId || game.requiresServerId;

  const handleAddToCart = () => {
    if (!selected) {
      setError('Please select a top up package first.');
      return;
    }
    if (game.requiresUserId && !ID_PATTERNS[game.userIdFormat].test(userId.trim())) {
      setError(`Please enter a valid ${game.userIdLabel}.`);
      return;
    }
    if (game.requiresServerId && !serverId.trim()) {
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
      userId: game.requiresUserId ? userId.trim() : '',
      serverId: game.requiresServerId ? serverId.trim() : undefined,
    });
    setSelected(null);
    setQuantity(1);
  };

  return (
    <div className="pb-10">
      {/* Banner */}
      <div className="relative h-52 sm:h-72 overflow-hidden">
        <img src={assetUrl(game.bannerImage)} alt="" className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/50 to-slate-950/20" />
        <div className="absolute bottom-0 left-0 right-0">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 pb-6 flex items-end gap-4">
            <img
              src={assetUrl(game.iconImage)}
              alt=""
              className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border-2 border-white/20 shadow-xl"
            />
            <div className="pb-1">
              <h1 className="text-xl sm:text-3xl font-black text-white drop-shadow">{game.title}</h1>
              <p className="text-slate-300 text-sm mt-1 flex flex-wrap items-center gap-x-3">
                <span>{game.publisher}</span>
                {game.ratings > 0 && <span className="flex items-center gap-1"><Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />{game.ratings.toFixed(1)}</span>}
                {game.playersOnline && <span className="flex items-center gap-1"><Users className="w-3.5 h-3.5 text-accent-400" />{game.playersOnline}</span>}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 mt-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main column */}
        <div className="lg:col-span-2">
          <div className="flex items-center gap-2 text-sm font-bold text-white mb-4">
            <span className="w-7 h-7 rounded-lg bg-brand-500/15 border border-brand-500/30 text-brand-400 flex items-center justify-center text-xs font-black">1</span>
            Select {game.currencyName}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {game.denominations.map((d) => {
              const isSelected = selected?.id === d.id;
              return (
                <button
                  key={d.id}
                  onClick={() => { setSelected(d); setError(''); }}
                  aria-pressed={isSelected}
                  className={`relative rounded-xl border p-3.5 text-left transition-all duration-200 ${
                    isSelected
                      ? 'border-brand-400 bg-brand-500/10 ring-2 ring-brand-400/30'
                      : 'border-white/10 bg-slate-900 hover:border-brand-500/40 hover:bg-slate-800/60'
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
                      <span className="w-5 h-5 rounded-full bg-brand-400 flex items-center justify-center">
                        <Check className="w-3 h-3 text-slate-950" strokeWidth={3} />
                      </span>
                    )}
                  </div>
                  <p className="text-sm font-bold text-white mt-2 leading-tight">{d.name}</p>
                  {d.bonus && <p className="text-[11px] font-semibold text-brand-400 mt-0.5">{d.bonus}</p>}
                  <p className="text-xs text-slate-400 mt-2 font-semibold">{money(d.price)}</p>
                </button>
              );
            })}
          </div>

          {game.denominations.length === 0 && <p className="text-sm text-slate-400">No packages are available for this game right now.</p>}

          {needsAccount && (
            <>
              <div className="flex items-center gap-2 text-sm font-bold text-white mt-8 mb-4">
                <span className="w-7 h-7 rounded-lg bg-brand-500/15 border border-brand-500/30 text-brand-400 flex items-center justify-center text-xs font-black">2</span>
                Enter account details
              </div>
              <div className={`grid gap-3 ${game.requiresUserId && game.requiresServerId ? 'sm:grid-cols-2' : ''}`}>
                {game.requiresUserId && (
                  <div>
                    <label htmlFor="player-id" className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">{game.userIdLabel}</label>
                    <input
                      id="player-id"
                      value={userId}
                      onChange={(e) => setUserId(game.userIdFormat === 'numeric' ? e.target.value.replace(/\D/g, '') : e.target.value)}
                      placeholder={game.userIdPlaceholder}
                      inputMode={game.userIdFormat === 'numeric' ? 'numeric' : 'text'}
                      maxLength={120}
                      autoComplete="off"
                      className={fieldClass}
                    />
                  </div>
                )}
                {game.requiresServerId && (
                  <div>
                    <label htmlFor="server-id" className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">Server / Region</label>
                    {game.serverOptions.length > 0 ? (
                      <select id="server-id" value={serverId} onChange={(e) => setServerId(e.target.value)} className={fieldClass + ' cursor-pointer'}>
                        <option value="">Select server…</option>
                        {game.serverOptions.map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    ) : (
                      <input id="server-id" value={serverId} onChange={(e) => setServerId(e.target.value)} maxLength={120} autoComplete="off" className={fieldClass} />
                    )}
                  </div>
                )}
              </div>
              <div className="flex items-start gap-2 mt-3 text-xs text-slate-400 bg-slate-900/60 border border-white/5 rounded-xl px-3.5 py-3">
                <Info className="w-4 h-4 text-accent-400 shrink-0 mt-0.5" />
                <span>
                  {game.userIdHelp} We never ask for your password.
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
                  <span className="w-10 h-10 rounded-lg bg-brand-500/10 border border-brand-500/20 flex items-center justify-center text-lg">
                    {game.currencyIcon}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-white truncate">{selected.name}</p>
                    {selected.bonus && <p className="text-[11px] text-brand-400 font-semibold">{selected.bonus}</p>}
                  </div>
                  <p className="text-sm font-bold text-brand-400">{money(selected.price)}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">Quantity</p>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setQuantity(Math.max(1, quantity - 1))}
                      aria-label="Decrease quantity"
                      className="w-9 h-9 rounded-lg bg-slate-800 border border-white/10 text-white font-bold hover:bg-slate-700 transition-colors"
                    >
                      −
                    </button>
                    <span className="flex-1 text-center text-sm font-bold text-white">{quantity}</span>
                    <button
                      onClick={() => setQuantity(Math.min(maxQuantity, quantity + 1))}
                      aria-label="Increase quantity"
                      className="w-9 h-9 rounded-lg bg-slate-800 border border-white/10 text-white font-bold hover:bg-slate-700 transition-colors"
                    >
                      +
                    </button>
                  </div>
                </div>
                <div className="border-t border-white/5 pt-3 flex items-center justify-between">
                  <span className="text-sm text-slate-400">Subtotal</span>
                  <span className="text-lg font-black text-white">{money(selected.price * quantity)}</span>
                </div>
              </div>
            ) : (
              <p className="mt-4 text-sm text-slate-500 leading-relaxed">
                Select a {game.currencyName.toLowerCase()} package to see your order summary here.
              </p>
            )}

            {error && (
              <p role="alert" className="mt-4 text-sm text-rose-300 bg-rose-500/10 border border-rose-500/20 rounded-lg px-3 py-2">
                {error}
              </p>
            )}

            <button
              onClick={handleAddToCart}
              disabled={!selected}
              className={`mt-5 w-full flex items-center justify-center gap-2 font-bold py-3.5 rounded-xl transition-all ${
                selected
                  ? 'bg-brand-400 hover:bg-brand-300 text-brand-950 active:scale-[0.98]'
                  : 'bg-slate-800 text-slate-500 cursor-not-allowed'
              }`}
            >
              <ShoppingCart className="w-4 h-4" />
              Add to Cart
            </button>

            <div className="mt-4 space-y-2">
              {gameNotes.map((note) => (
                <p key={note} className="flex items-center gap-2 text-xs text-slate-400">
                  <ShieldCheck className="w-3.5 h-3.5 text-brand-400" /> {note}
                </p>
              ))}
            </div>
          </div>

          <div className="mt-4 bg-slate-900/60 border border-white/5 rounded-2xl p-5">
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">About this game</h4>
            <p className="text-sm text-slate-400 mt-2 leading-relaxed">{game.description}</p>
            <a href="/games" className="mt-3 inline-flex items-center text-xs font-semibold text-brand-400 hover:text-brand-300">
              Browse more games <ChevronRight className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
