import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import type { Game } from '@/lib/types';
import { GameCard } from '@/components/GameCard';
import { Hero } from '@/components/Hero';
import { ChevronRight, ShieldCheck, Timer, Headset, BadgePercent, Sparkles, Flame } from 'lucide-react';

const PERKS = [
  { icon: Timer, title: 'Instant Delivery', desc: 'Orders process in seconds, automatically 24/7.' },
  { icon: ShieldCheck, title: '100% Secure', desc: 'Official payment channels, no account password needed.' },
  { icon: BadgePercent, title: 'Best Prices', desc: 'Lowest rates guaranteed with weekly promo codes.' },
  { icon: Headset, title: '24/7 Support', desc: 'Real humans ready to help via live chat anytime.' },
];

export default function LandingPage() {
  const [games, setGames] = useState<Game[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.listGames().then((g) => {
      setGames(g);
      setLoading(false);
    });
  }, []);

  const featured = games.filter((g) => g.featured).slice(0, 3);
  const popular = games.filter((g) => g.popular).slice(0, 8);

  return (
    <div>
      <Hero />

      {/* Perks strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-10 relative z-10">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {PERKS.map((perk) => (
            <div
              key={perk.title}
              className="bg-slate-900/90 backdrop-blur border border-white/5 rounded-2xl p-4 flex items-start gap-3 hover:border-emerald-500/30 transition-colors"
            >
              <span className="shrink-0 w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
                <perk.icon className="w-5 h-5 text-emerald-400" />
              </span>
              <div>
                <h3 className="text-sm font-bold text-white">{perk.title}</h3>
                <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">{perk.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Featured banner games */}
      {featured.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-16">
          <SectionHeader
            icon={<Sparkles className="w-4 h-4 text-amber-400" />}
            title="Featured Games"
            subtitle="Hand-picked titles with exclusive rates"
            href="#/games"
          />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {featured.map((game, i) => (
              <a
                key={game.id}
                href={`#/game/${game.slug}`}
                className="group relative overflow-hidden rounded-3xl aspect-[4/3] border border-white/5 hover:border-emerald-500/40 transition-all duration-300"
              >
                <img
                  src={game.bannerImage}
                  alt={game.title}
                  loading={i === 0 ? 'eager' : 'lazy'}
                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-5">
                  <span className="inline-block px-2.5 py-1 rounded-full bg-emerald-400 text-emerald-950 text-[10px] font-bold uppercase tracking-wide mb-2">
                    {game.genre}
                  </span>
                  <h3 className="text-xl font-extrabold text-white drop-shadow">{game.title}</h3>
                  <p className="text-sm text-slate-300 mt-1 flex items-center gap-1">
                    Top up {game.currencyName} <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                  </p>
                </div>
              </a>
            ))}
          </div>
        </section>
      )}

      {/* Popular grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-16">
        <SectionHeader
          icon={<Flame className="w-4 h-4 text-orange-400" />}
          title="Most Popular"
          subtitle="The titles gamers top up the most"
          href="#/games"
        />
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
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
            {popular.map((game) => (
              <GameCard key={game.id} game={game} />
            ))}
          </div>
        )}
      </section>

      {/* How it works */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-20">
        <div className="text-center mb-10">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white">Top up in 3 easy steps</h2>
          <p className="text-slate-400 text-sm mt-2">From selection to in-game credit in under a minute.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 max-w-4xl mx-auto">
          {[
            { step: '1', title: 'Pick your game & package', desc: 'Choose the denomination that fits your budget.' },
            { step: '2', title: 'Enter your player ID', desc: 'No login or password required — just your game ID.' },
            { step: '3', title: 'Pay & receive instantly', desc: 'Pay via e-wallet, QRIS, VA, or card. Credits arrive in seconds.' },
          ].map((s) => (
            <div key={s.step} className="relative bg-slate-900 border border-white/5 rounded-2xl p-5 text-center">
              <span className="inline-flex w-10 h-10 rounded-full bg-gradient-to-br from-emerald-400 to-cyan-500 text-slate-950 font-black items-center justify-center text-sm mb-3">
                {s.step}
              </span>
              <h3 className="text-sm font-bold text-white">{s.title}</h3>
              <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-20">
        <div className="relative overflow-hidden rounded-3xl border border-white/5">
          <img
            src="https://images.pexels.com/photos/9072388/pexels-photo-9072388.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
            alt="Gamers competing"
            loading="lazy"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-950/85 to-slate-950/40" />
          <div className="relative px-6 py-14 sm:px-12 text-center sm:text-left max-w-xl">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white leading-tight">
              Ready to level up your game?
            </h2>
            <p className="mt-3 text-slate-300 text-sm leading-relaxed">
              Join thousands of players topping up daily with instant delivery and the best rates in the market.
            </p>
            <a
              href="#/games"
              className="inline-flex mt-6 items-center gap-2 bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-bold px-6 py-3 rounded-xl transition-colors"
            >
              Browse all games <ChevronRight className="w-4 h-4" />
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}

function SectionHeader({ icon, title, subtitle, href }: { icon: React.ReactNode; title: string; subtitle: string; href: string }) {
  return (
    <div className="flex items-end justify-between mb-5">
      <div>
        <h2 className="flex items-center gap-2 text-xl sm:text-2xl font-extrabold text-white">
          {icon}
          {title}
        </h2>
        <p className="text-slate-400 text-sm mt-1">{subtitle}</p>
      </div>
      <a href={href} className="text-sm font-semibold text-emerald-400 hover:text-emerald-300 flex items-center gap-0.5 transition-colors">
        View all <ChevronRight className="w-4 h-4" />
      </a>
    </div>
  );
}
