import type { ReactNode } from 'react';
import { ChevronRight, Sparkles, Flame } from 'lucide-react';
import { api, assetUrl } from '@/lib/api';
import { iconFor } from '@/lib/icons';
import { useSettings } from '@/lib/settings-context';
import { useLoad } from '@/lib/use-load';
import { GameCard } from '@/components/GameCard';
import { Hero } from '@/components/Hero';
import { GameGridSkeleton, LoadError } from '@/components/feedback';

export default function LandingPage() {
  const { home } = useSettings().settings;
  const { data: games, error, loading, reload } = useLoad(api.listGames);

  const featured = (games ?? []).filter((g) => g.featured).slice(0, home.featuredCount);
  const popular = (games ?? []).filter((g) => g.popular).slice(0, home.popularCount);

  return (
    <div>
      <Hero />

      {home.perks.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-10 relative z-10">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {home.perks.map((perk, i) => {
              const Icon = iconFor(perk.icon);
              return (
                <div
                  key={i}
                  className="bg-slate-900/90 backdrop-blur border border-white/5 rounded-2xl p-4 flex items-start gap-3 hover:border-brand-500/30 transition-colors"
                >
                  <span className="shrink-0 w-10 h-10 rounded-xl bg-brand-500/10 border border-brand-500/20 flex items-center justify-center">
                    <Icon className="w-5 h-5 text-brand-400" />
                  </span>
                  <div>
                    <h2 className="text-sm font-bold text-white">{perk.title}</h2>
                    <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">{perk.text}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {error && <LoadError message={error} onRetry={reload} />}

      {featured.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-16">
          <SectionHeader icon={<Sparkles className="w-4 h-4 text-amber-400" />} title={home.featuredTitle} subtitle={home.featuredText} />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {featured.map((game) => (
              <a
                key={game.id}
                href={`/game/${game.slug}`}
                className="group relative overflow-hidden rounded-3xl aspect-[4/3] border border-white/5 hover:border-brand-500/40 transition-all duration-300"
              >
                {game.bannerImage && (
                  <img
                    src={assetUrl(game.bannerImage)}
                    alt=""
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-5">
                  <span className="inline-block px-2.5 py-1 rounded-full bg-brand-400 text-brand-950 text-[10px] font-bold uppercase tracking-wide mb-2">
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

      {(popular.length > 0 || (loading && home.popularCount > 0)) && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-16">
          <SectionHeader icon={<Flame className="w-4 h-4 text-orange-400" />} title={home.popularTitle} subtitle={home.popularText} />
          {loading ? (
            <GameGridSkeleton />
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
              {popular.map((game) => (
                <GameCard key={game.id} game={game} />
              ))}
            </div>
          )}
        </section>
      )}

      {home.steps.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-20">
          <div className="text-center mb-10">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white">{home.stepsTitle}</h2>
            <p className="text-slate-400 text-sm mt-2">{home.stepsText}</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 max-w-4xl mx-auto">
            {home.steps.map((step, i) => (
              <div key={i} className="relative bg-slate-900 border border-white/5 rounded-2xl p-5 text-center">
                <span className="inline-flex w-10 h-10 rounded-full bg-gradient-to-br from-brand-400 to-accent-500 text-brand-950 font-black items-center justify-center text-sm mb-3">
                  {i + 1}
                </span>
                <h3 className="text-sm font-bold text-white">{step.title}</h3>
                <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">{step.text}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {home.ctaTitle && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-20">
          <div className="relative overflow-hidden rounded-3xl border border-white/5">
            {home.ctaImage && <img src={assetUrl(home.ctaImage)} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover" />}
            <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-950/85 to-slate-950/40" />
            <div className="relative px-6 py-14 sm:px-12 text-center sm:text-left max-w-xl">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-white leading-tight">{home.ctaTitle}</h2>
              <p className="mt-3 text-slate-300 text-sm leading-relaxed">{home.ctaText}</p>
              {home.ctaLabel && (
                <a
                  href={home.ctaUrl}
                  className="inline-flex mt-6 items-center gap-2 bg-brand-400 hover:bg-brand-300 text-brand-950 font-bold px-6 py-3 rounded-xl transition-colors"
                >
                  {home.ctaLabel} <ChevronRight className="w-4 h-4" />
                </a>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

function SectionHeader({ icon, title, subtitle }: { icon: ReactNode; title: string; subtitle: string }) {
  return (
    <div className="flex items-end justify-between mb-5">
      <div>
        <h2 className="flex items-center gap-2 text-xl sm:text-2xl font-extrabold text-white">
          {icon}
          {title}
        </h2>
        <p className="text-slate-400 text-sm mt-1">{subtitle}</p>
      </div>
      <a href="/games" className="shrink-0 text-sm font-semibold text-brand-400 hover:text-brand-300 flex items-center gap-0.5 transition-colors">
        View all <ChevronRight className="w-4 h-4" />
      </a>
    </div>
  );
}
