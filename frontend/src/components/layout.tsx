import { useState } from 'react';
import { ShoppingCart, Menu, X, Zap, Search } from 'lucide-react';
import { useCart } from '@/lib/cart-context';

const NAV_LINKS = [
  { href: '#/', label: 'Home' },
  { href: '#/games', label: 'Games' },
  { href: '#/track', label: 'Track Order' },
];

export function Header() {
  const { count, setOpen } = useCart();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-slate-950/80 backdrop-blur-xl border-b border-white/5">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <a href="#/" className="flex items-center gap-2.5 group">
            <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-500 flex items-center justify-center">
              <Zap className="w-5 h-5 text-slate-950" strokeWidth={2.5} />
            </span>
            <span className="text-lg font-extrabold tracking-tight text-white">
              TopUp<span className="text-emerald-400">Zone</span>
            </span>
          </a>

          <nav className="hidden md:flex items-center gap-1">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="px-4 py-2 rounded-lg text-sm font-medium text-slate-300 hover:text-white hover:bg-white/5 transition-colors"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <a
              href="#/track"
              className="hidden md:flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-slate-300 hover:text-white transition-colors"
            >
              <Search className="w-4 h-4" />
              Track
            </a>
            <button
              onClick={() => setOpen(true)}
              className="relative flex items-center gap-2 bg-white/5 hover:bg-white/10 border border-white/10 text-white px-3.5 py-2 rounded-xl text-sm font-semibold transition-colors"
            >
              <ShoppingCart className="w-4 h-4" />
              <span className="hidden sm:inline">Cart</span>
              {count > 0 && (
                <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-emerald-400 text-slate-950 text-[11px] font-bold flex items-center justify-center">
                  {count}
                </span>
              )}
            </button>
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="md:hidden p-2 text-slate-300 hover:text-white"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {mobileOpen && (
        <nav className="md:hidden border-t border-white/5 bg-slate-950 px-4 py-3 space-y-1">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={() => setMobileOpen(false)}
              className="block px-4 py-2.5 rounded-lg text-sm font-medium text-slate-300 hover:text-white hover:bg-white/5"
            >
              {link.label}
            </a>
          ))}
        </nav>
      )}
    </header>
  );
}

export function Footer() {
  return (
    <footer className="border-t border-white/5 bg-slate-950 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-500 flex items-center justify-center">
                <Zap className="w-5 h-5 text-slate-950" strokeWidth={2.5} />
              </span>
              <span className="text-lg font-extrabold tracking-tight text-white">
                TopUp<span className="text-emerald-400">Zone</span>
              </span>
            </div>
            <p className="mt-3 text-sm text-slate-400 leading-relaxed max-w-md">
              The fastest way to top up your favorite games. Instant delivery, secure payments, and 24/7 support for
              gamers across the region.
            </p>
          </div>
          <div>
            <h4 className="text-sm font-bold text-white mb-3">Quick Links</h4>
            <ul className="space-y-2 text-sm">
              <li><a href="#/games" className="text-slate-400 hover:text-emerald-400 transition-colors">All Games</a></li>
              <li><a href="#/track" className="text-slate-400 hover:text-emerald-400 transition-colors">Track Order</a></li>
              <li><a href="#/admin" className="text-slate-400 hover:text-emerald-400 transition-colors">Admin Panel</a></li>
            </ul>
          </div>
          <div>
            <h4 className="text-sm font-bold text-white mb-3">Support</h4>
            <ul className="space-y-2 text-sm">
              <li className="text-slate-400">support@topupzone.gg</li>
              <li className="text-slate-400">Live chat 24/7</li>
              <li className="text-slate-400">WhatsApp: +62 812 0000 0000</li>
            </ul>
          </div>
        </div>
        <div className="mt-10 pt-6 border-t border-white/5 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-xs text-slate-500">© 2026 TopUpZone. All rights reserved.</p>
          <p className="text-xs text-slate-500">All game trademarks are property of their respective owners.</p>
        </div>
      </div>
    </footer>
  );
}
