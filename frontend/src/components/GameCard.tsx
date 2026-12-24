import { assetUrl } from '@/lib/api';
import { useSettings } from '@/lib/settings-context';
import type { Game } from '@/lib/types';
import { Star, Users, TrendingUp } from 'lucide-react';

export function GameCard({ game }: { game: Game }) {
  const { money } = useSettings();
  const cheapest = game.denominations.filter((d) => d.active).sort((a, b) => a.price - b.price)[0];

  return (
    <a
      href={`/game/${game.slug}`}
      className="group relative flex flex-col overflow-hidden rounded-2xl bg-slate-900 border border-white/5 hover:border-brand-500/40 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-brand-500/5"
    >
      <div className="relative aspect-[16/10] overflow-hidden">
        <img
          src={assetUrl(game.coverImage)}
          alt=""
          loading="lazy"
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/20 to-transparent" />
        <div className="absolute top-3 left-3 flex gap-1.5">
          {game.featured && (
            <span className="px-2 py-0.5 rounded-full bg-amber-400/90 text-amber-950 text-[10px] font-bold uppercase tracking-wide">
              Featured
            </span>
          )}
          {game.popular && (
            <span className="px-2 py-0.5 rounded-full bg-brand-400/90 text-brand-950 text-[10px] font-bold uppercase tracking-wide flex items-center gap-1">
              <TrendingUp className="w-2.5 h-2.5" /> Hot
            </span>
          )}
        </div>
        <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between">
          <div>
            <h3 className="text-white font-bold text-sm leading-tight drop-shadow">{game.title}</h3>
            <p className="text-slate-300 text-xs mt-0.5">{game.publisher}</p>
          </div>
          <span className="shrink-0 px-2 py-0.5 rounded-md bg-white/10 backdrop-blur text-white text-[10px] font-semibold">
            {game.genre}
          </span>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 px-4 py-3">
        <div className="flex items-center gap-3 text-xs text-slate-400">
          {game.ratings > 0 && (
            <span className="flex items-center gap-1">
              <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
              {game.ratings.toFixed(1)}
            </span>
          )}
          {game.playersOnline && (
            <span className="hidden sm:flex items-center gap-1">
              <Users className="w-3.5 h-3.5 text-accent-400" />
              {game.playersOnline}
            </span>
          )}
        </div>
        {cheapest && (
          <span className="text-xs font-bold text-brand-400">
            from {money(cheapest.price)}
          </span>
        )}
      </div>
    </a>
  );
}
