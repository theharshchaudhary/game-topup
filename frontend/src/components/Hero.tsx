import { Play, Zap, ShieldCheck } from 'lucide-react';
import { assetUrl } from '@/lib/api';
import { useSettings } from '@/lib/settings-context';

export function Hero() {
  const { home } = useSettings().settings;

  return (
    <section className="relative overflow-hidden">
      <div className="absolute inset-0">
        {home.heroImage && <img src={assetUrl(home.heroImage)} alt="" fetchPriority="high" className="w-full h-full object-cover" />}
        <div className="absolute inset-0 bg-gradient-to-b from-slate-950/70 via-slate-950/80 to-slate-950" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgb(var(--brand-500)/0.15),transparent_60%)]" />
      </div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-28 sm:pt-28 sm:pb-36 text-center">
        {home.heroBadge && (
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-brand-500/10 border border-brand-500/25 text-brand-300 text-xs font-semibold mb-6">
            <Zap className="w-3.5 h-3.5" />
            {home.heroBadge}
          </div>
        )}
        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight text-white leading-[1.1] max-w-3xl mx-auto">
          {home.heroTitle}{' '}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-400 to-accent-400">{home.heroHighlight}</span>
        </h1>
        <p className="mt-5 text-slate-300 text-base sm:text-lg max-w-xl mx-auto leading-relaxed">{home.heroText}</p>
        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
          {home.heroPrimaryLabel && (
            <a
              href={home.heroPrimaryUrl}
              className="inline-flex items-center gap-2 bg-brand-400 hover:bg-brand-300 text-brand-950 font-bold px-7 py-3.5 rounded-xl transition-all hover:scale-[1.02] active:scale-[0.98]"
            >
              <Play className="w-4 h-4 fill-current" />
              {home.heroPrimaryLabel}
            </a>
          )}
          {home.heroSecondaryLabel && (
            <a
              href={home.heroSecondaryUrl}
              className="inline-flex items-center gap-2 bg-white/5 hover:bg-white/10 border border-white/10 text-white font-semibold px-7 py-3.5 rounded-xl transition-colors"
            >
              <ShieldCheck className="w-4 h-4 text-brand-400" />
              {home.heroSecondaryLabel}
            </a>
          )}
        </div>

        {home.stats.length > 0 && (
          <div className="mt-12 flex flex-wrap items-center justify-center gap-x-10 gap-y-4 text-center">
            {home.stats.map((stat, i) => (
              <div key={i}>
                <p className="text-2xl font-black text-white">{stat.value}</p>
                <p className="text-xs text-slate-400 mt-0.5">{stat.label}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
