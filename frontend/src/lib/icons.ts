import {
  BadgePercent, Building2, Clock, CreditCard, Flame, Gamepad2, Gift, Globe, Headset, Heart, QrCode,
  ShieldCheck, Smartphone, Sparkles, Star, Store, Timer, Trophy, Users, Wallet, Zap, type LucideIcon,
} from 'lucide-react';

/** Icons the admin can choose from in settings. */
export const ICONS: Record<string, LucideIcon> = {
  zap: Zap, timer: Timer, clock: Clock, shield: ShieldCheck, percent: BadgePercent, headset: Headset,
  gift: Gift, star: Star, heart: Heart, trophy: Trophy, flame: Flame, sparkles: Sparkles, users: Users,
  globe: Globe, gamepad: Gamepad2, wallet: Wallet, smartphone: Smartphone, qr: QrCode, bank: Building2,
  store: Store, card: CreditCard,
};

export const iconFor = (name: string | undefined, fallback: LucideIcon = Zap): LucideIcon => ICONS[name ?? ''] ?? fallback;
