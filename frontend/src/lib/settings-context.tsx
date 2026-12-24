import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, assetUrl, errorMessage } from './api';
import { moneyFormatter } from './format';
import type { StoreSettings } from './types';

type SettingsContextValue = { settings: StoreSettings; money: (value: number) => string; reload: () => Promise<void> };

const SettingsContext = createContext<SettingsContextValue | null>(null);

/** The server embeds settings in the page, so the first paint is already branded. */
function embeddedSettings(): StoreSettings | null {
  const text = document.getElementById('boot')?.textContent;
  return text ? (JSON.parse(text) as { settings: StoreSettings }).settings : null;
}

/** Tailwind's brand-* and accent-* colours read these variables. */
function applyTheme(name: string, hex: string): void {
  const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const mix = (target: number, amount: number) => rgb.map((c) => Math.round(c + (target - c) * amount)).join(' ');
  // Shade 950 is the text colour on top of 400: dark on light themes, white on dark ones.
  const isLight = (rgb[0] * 299 + rgb[1] * 587 + rgb[2] * 114) / 1000 > 140;
  const shades = { 300: mix(255, 0.3), 400: rgb.join(' '), 500: mix(0, 0.15), 950: isLight ? mix(0, 0.85) : '255 255 255' };
  for (const [shade, value] of Object.entries(shades)) {
    document.documentElement.style.setProperty(`--${name}-${shade}`, value);
  }
}

function applyBranding({ theme, general }: StoreSettings): void {
  applyTheme('brand', theme.primaryColor);
  applyTheme('accent', theme.accentColor);
  if (general.favicon) {
    const link = document.head.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (link) {
      link.removeAttribute('type');
      link.href = assetUrl(general.favicon);
    }
  }
}

function loadAnalytics(id: string): void {
  if (!id || document.getElementById('ga')) return;
  const script = document.createElement('script');
  script.id = 'ga';
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
  document.head.append(script);
  const w = window as unknown as { dataLayer: unknown[]; gtag: (...args: unknown[]) => void };
  w.dataLayer = w.dataLayer ?? [];
  w.gtag = function () {
    // eslint-disable-next-line prefer-rest-params
    w.dataLayer.push(arguments);
  };
  w.gtag('js', new Date());
  w.gtag('config', id);
}

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<StoreSettings | null>(() => {
    const embedded = embeddedSettings();
    if (embedded) applyBranding(embedded);
    return embedded;
  });
  const [error, setError] = useState('');

  const reload = useCallback(async () => {
    const next = await api.settings();
    applyBranding(next);
    setSettings(next);
  }, []);

  const start = useCallback(() => {
    setError('');
    reload().catch((e) => setError(errorMessage(e)));
  }, [reload]);

  useEffect(() => {
    if (!settings) start();
    // Only the first load; later refreshes are explicit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (settings && !window.location.pathname.startsWith('/admin')) loadAnalytics(settings.gaId);
  }, [settings]);

  const value = useMemo(
    () => (settings ? { settings, money: moneyFormatter(settings.general), reload } : null),
    [settings, reload]
  );

  if (!value) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 px-4 text-center">
        {error ? (
          <>
            <p className="text-slate-300">{error}</p>
            <button onClick={start} className="bg-white/10 hover:bg-white/15 text-white font-semibold px-5 py-2.5 rounded-xl">
              Try again
            </button>
          </>
        ) : (
          <span role="status" aria-label="Loading" className="w-8 h-8 rounded-full border-2 border-slate-700 border-t-slate-300 animate-spin" />
        )}
      </div>
    );
  }
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useSettings(): SettingsContextValue {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used within SettingsProvider');
  return ctx;
}
