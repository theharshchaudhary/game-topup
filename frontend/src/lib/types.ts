export type Denomination = {
  id: string;
  name: string;
  amount: number;
  price: number;
  bonus?: string | null;
  badge?: string | null;
  active: boolean;
};

export type UserIdFormat = 'numeric' | 'alphanumeric' | 'any';

export type Game = {
  id: string;
  slug: string;
  title: string;
  publisher: string;
  genre: string;
  description: string;
  currencyName: string;
  currencyIcon: string;
  coverImage: string;
  bannerImage: string;
  iconImage: string;
  featured: boolean;
  popular: boolean;
  active: boolean;
  sortOrder: number;
  ratings: number;
  playersOnline: string;
  requiresUserId: boolean;
  userIdLabel: string;
  userIdPlaceholder: string;
  userIdHelp: string;
  userIdFormat: UserIdFormat;
  requiresServerId: boolean;
  serverOptions: string[];
  denominations: Denomination[];
};

export type AdminGame = Game & { metaTitle: string; metaDescription: string; noindex: boolean };

export type PaymentMethod = {
  id: string;
  category: string;
  name: string;
  provider: string;
  feeFlat: number;
  feePercent: number;
  instructions: string;
  image: string;
  active: boolean;
  sortOrder: number;
};

export const ORDER_STATUSES = ['pending', 'paid', 'processing', 'completed', 'failed', 'refunded', 'expired'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export type CartItem = {
  id: string;
  gameId: string;
  gameTitle: string;
  gameIcon: string;
  denominationId: string;
  denominationName: string;
  quantity: number;
  price: number;
  userId: string;
  serverId?: string;
};

export type OrderItem = {
  gameId: string | null;
  gameTitle: string;
  gameIcon: string;
  denominationId: string | null;
  denominationName: string;
  quantity: number;
  price: number;
  userId: string | null;
  serverId: string | null;
};

export type Order = {
  id: string;
  reference: string;
  status: OrderStatus;
  items: OrderItem[];
  subtotal: number;
  fee: number;
  discount: number;
  total: number;
  paymentMethodName: string;
  paymentInstructions: string;
  paymentImage: string;
  promoCode: string | null;
  contactEmail: string;
  createdAt: string;
  updatedAt: string;
  gameTitle: string | null;
  userId: string | null;
};

export type OrderLine = { gameId: string; denominationId: string; quantity: number; userId: string; serverId?: string };

export type Quote = {
  subtotal: number;
  fee: number;
  discount: number;
  total: number;
  promoCode: string | null;
  promoError: string | null;
  items: { denominationId: string; price: number }[];
};

export type PromoCode = {
  id: string;
  code: string;
  type: 'percent' | 'flat';
  value: number;
  minSpend: number;
  maxDiscount: number | null;
  usageLimit: number;
  usedCount: number;
  active: boolean;
  expiresAt: string | null;
};

export type AdminStats = {
  revenue: number;
  orders: number;
  completedOrders: number;
  pendingOrders: number;
  customers: number;
  revenueByDay: { date: string; total: number }[];
  topGames: { title: string; icon: string; orders: number; revenue: number }[];
  recentOrders: Order[];
};

export type Paginated<T> = { data: T[]; meta: { current_page: number; last_page: number; total: number; awaiting: number } };

export type ContentPage = {
  id: string;
  slug: string;
  title: string;
  body: string;
  metaTitle: string;
  metaDescription: string;
  noindex: boolean;
  active: boolean;
  showInFooter: boolean;
  sortOrder: number;
};

export type AdminUser = { name: string; email: string; usesDemoPassword: boolean };

type LinkItem = { label: string; url: string };

export type StoreSettings = {
  general: {
    siteName: string;
    logo: string;
    favicon: string;
    supportEmail: string;
    timezone: string;
    currencyCode: string;
    currencySymbol: string;
    currencyPosition: 'before' | 'before-space' | 'after' | 'after-space';
    currencyDecimals: number;
    thousandsSeparator: 'dot' | 'comma' | 'space' | 'none';
    decimalSeparator: 'dot' | 'comma';
  };
  theme: { primaryColor: string; accentColor: string };
  home: {
    heroBadge: string;
    heroTitle: string;
    heroHighlight: string;
    heroText: string;
    heroImage: string;
    heroPrimaryLabel: string;
    heroPrimaryUrl: string;
    heroSecondaryLabel: string;
    heroSecondaryUrl: string;
    stats: { value: string; label: string }[];
    perks: { icon: string; title: string; text: string }[];
    featuredTitle: string;
    featuredText: string;
    featuredCount: number;
    popularTitle: string;
    popularText: string;
    popularCount: number;
    stepsTitle: string;
    stepsText: string;
    steps: { title: string; text: string }[];
    ctaTitle: string;
    ctaText: string;
    ctaLabel: string;
    ctaUrl: string;
    ctaImage: string;
  };
  navigation: {
    announcement: string;
    headerLinks: LinkItem[];
    footerText: string;
    footerLinks: LinkItem[];
    supportLines: LinkItem[];
    copyright: string;
    disclaimer: string;
  };
  catalog: { title: string; text: string; genres: string[]; gameNotes: string[]; maxQuantity: number };
  checkout: {
    paymentCategories: { name: string; icon: string }[];
    promoHint: string;
    successTitle: string;
    successText: string;
    termsText: string;
    expireMinutes: number;
  };
  footerPages: LinkItem[];
  gaId: string;
};

export type SettingValue = string | number | boolean | string[] | Record<string, string | number | boolean>[];

export type SettingField = {
  key: string;
  label: string;
  type: 'text' | 'textarea' | 'markdown' | 'number' | 'boolean' | 'color' | 'image' | 'icon' | 'select' | 'tags' | 'list' | 'secret';
  default: SettingValue;
  section?: string;
  help?: string;
  required?: boolean;
  integer?: boolean;
  min?: number;
  max?: number;
  options?: { value: string; label: string }[];
  fields?: SettingField[];
  isSet?: boolean;
};

export type SettingsGroup = {
  key: string;
  label: string;
  help: string | null;
  fields: SettingField[];
  values: Record<string, SettingValue>;
};

export type EmailLog = { id: string; recipient: string; subject: string; status: string; error: string | null; createdAt: string };

export type SeoData = {
  status: number;
  title: string;
  description: string;
  canonical: string;
  robots: string;
  image: string;
  type: string;
  jsonLd: object[];
};
