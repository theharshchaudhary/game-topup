import { useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/api';
import type { Game, GameGenre } from '@/lib/types';
import { GameCard } from '@/components/GameCard';
import { Search } from 'lucide-react';

const GENRES: (GameGenre | 'All')[] = ['All', 'MOBA', 'FPS', 'Battle Royale', 'RPG', 'Sports', 'Casual', 'Strategy'];

export default function GamesPage() {
  const [games, setGames] = useState<Game[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [genre, setGenre] = useState<GameGenre | 'All'>('All');
  const [sort, setSort] = useState<'popular' | 'name' | 'price'>('popular');

  useEffect(() => {
    api.listGames().then((g) => {
      setGames(g);
      setLoading(false);
    });
  }, []);

  const filtered = useMemo(() => {
    let result = games;
    if (genre !== 'All') result = result.filter((g) => g.genre === genre);
    if (query.trim()) {
      const q = query.toLowerCase();
      result = result.filter((g) => g.title.toLowerCase().includes(q) || g.publisher.toLowerCase().includes(q));
    }
    const cheapest = (g: Game) => Math.min(...g.denominations.filter((d) => d.active).map((d) => d.price), Infinity);
    if (sort === 'name') result = [...result].sort((a, b) => a.title.localeCompare(b.title));
    if (sort === 'price') result = [...result].sort((a, b) => cheapest(a) - cheapest(b));
    if (sort === 'popular') result = [...result].sort((a, b) => Number(b.popular) - Number(a.popular));
    return result;
  }, [games, genre, query, sort]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8">
        <h1 className="text-3xl font-black text-white">All Games</h1>
        <p className="text-slate-400 text-sm mt-1.5">Choose a game to see available top up packages.</p>
      </div>

      <div className="flex flex-col lg:flex-row gap-4 mb-8">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search games or publishers..."
            className="w-full bg-slate-900 border border-white/10 rounded-xl pl-11 pr-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500/50 focus:ring-2 focus:ring-emerald-500/15 transition"
          />
        </div>
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as typeof sort)}
          className="bg-slate-900 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-emerald-500/50 cursor-pointer"
        >
          <option value="popular">Sort: Most popular</option>
          <option value="name">Sort: Name A–Z</option>
          <option value="price">Sort: Lowest price</option>
        </select>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-2 -mx-1 px-1 mb-8">
        {GENRES.map((g) => (
          <button
            key={g}
            onClick={() => setGenre(g)}
            className={`shrink-0 px-4 py-2 rounded-full text-xs font-bold transition-all ${
              genre === g
                ? 'bg-emerald-400 text-slate-950'
                : 'bg-slate-900 text-slate-300 border border-white/10 hover:border-emerald-500/40 hover:text-white'
            }`}
          >
            {g}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="rounded-2xl bg-slate-900 border border-white/5 overflow-hidden animate-pulse">
              <div className="aspect-[16/10] bg-slate-800" />
              <div className="p-4 space-y-2">
                <div className="h-3 bg-slate-800 rounded w-2/3" />
                <div className="h-3 bg-slate-800 rounded w-1/3" />
              </div>
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20">
          <p className="text-slate-400 text-lg font-semibold">No games found</p>
          <p className="text-slate-500 text-sm mt-1">Try a different search term or genre.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
          {filtered.map((game) => (
            <GameCard key={game.id} game={game} />
          ))}
        </div>
      )}
    </div>
  );
}
