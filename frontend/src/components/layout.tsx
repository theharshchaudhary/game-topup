import { useState } from 'react';
import { ShoppingCart, Menu, X } from 'lucide-react';
import { useCart } from '@/lib/cart-context';
import { useSettings } from '@/lib/settings-context';
import { Logo } from '@/components/Logo';

export function Header() {
  const { count, setOpen } = useCart();
  const { announcement, headerLinks } = useSettings().settings.navigation;
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <>
      {announcement && <p className="bg-brand-400 text-brand-950 text-center text-sm font-semibold px-4 py-2">{announcement}</p>}
      <header className="sticky top-0 z-40 bg-slate-950/80 backdrop-blur-xl border-b border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Logo />
            <nav className="hidden md:flex items-center gap-1" aria-label="Main">
              {headerLinks.map((link, i) => (
                <a
                  key={i}
                  href={link.url}
                  className="px-4 py-2 rounded-lg text-sm font-medium text-slate-300 hover:text-white hover:bg-white/5 transition-colors"
                >
                  {link.label}
                </a>
              ))}
            </nav>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setOpen(true)}
                aria-label={`Open cart, ${count} items`}
                className="relative flex items-center gap-2 bg-white/5 hover:bg-white/10 border border-white/10 text-white px-3.5 py-2 rounded-xl text-sm font-semibold transition-colors"
              >
                <ShoppingCart className="w-4 h-4" />
                <span className="hidden sm:inline">Cart</span>
                {count > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-5 h-5 px-1 rounded-full bg-brand-400 text-brand-950 text-[11px] font-bold flex items-center justify-center">
                    {count}
                  </span>
                )}
              </button>
              <button
                onClick={() => setMobileOpen(!mobileOpen)}
                aria-label="Menu"
                aria-expanded={mobileOpen}
                className="md:hidden p-2 text-slate-300 hover:text-white"
              >
                {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>

        {mobileOpen && (
          <nav className="md:hidden border-t border-white/5 bg-slate-950 px-4 py-3 space-y-1" aria-label="Main">
            {headerLinks.map((link, i) => (
              <a
                key={i}
                href={link.url}
                onClick={() => setMobileOpen(false)}
                className="block px-4 py-2.5 rounded-lg text-sm font-medium text-slate-300 hover:text-white hover:bg-white/5"
              >
                {link.label}
              </a>
            ))}
          </nav>
        )}
      </header>
    </>
  );
}

export function Footer() {
  const { navigation, footerPages } = useSettings().settings;
  const linkClass = 'text-slate-400 hover:text-brand-400 transition-colors';

  return (
    <footer className="border-t border-white/5 bg-slate-950 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2">
            <Logo />
            <p className="mt-3 text-sm text-slate-400 leading-relaxed max-w-md">{navigation.footerText}</p>
          </div>
          <div>
            <h2 className="text-sm font-bold text-white mb-3">Quick Links</h2>
            <ul className="space-y-2 text-sm">
              {[...navigation.footerLinks, ...footerPages].map((link, i) => (
                <li key={i}>
                  <a href={link.url} className={linkClass}>{link.label}</a>
                </li>
              ))}
            </ul>
          </div>
          {navigation.supportLines.length > 0 && (
            <div>
              <h2 className="text-sm font-bold text-white mb-3">Support</h2>
              <ul className="space-y-2 text-sm">
                {navigation.supportLines.map((line, i) => (
                  <li key={i} className="text-slate-400 break-words">
                    {line.url ? <a href={line.url} className={linkClass}>{line.label}</a> : line.label}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
        <div className="mt-10 pt-6 border-t border-white/5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <p>{navigation.copyright.replace('{year}', String(new Date().getFullYear()))}</p>
          <p>{navigation.disclaimer}</p>
        </div>
      </div>
    </footer>
  );
}
