export type GameGenre = 'MOBA' | 'FPS' | 'Battle Royale' | 'RPG' | 'Sports' | 'Casual' | 'Strategy';

export type Denomination = {
  id: string;
  name: string;
  amount: number;
  price: number;
  bonus?: string;
  badge?: string;
  active: boolean;
};

export type Game = {
  id: string;
  slug: string;
  title: string;
  publisher: string;
  genre: GameGenre;
  description: string;
  currencyName: string;
  currencyIcon: string;
  coverImage: string;
  bannerImage: string;
  iconImage: string;
  featured: boolean;
  popular: boolean;
  active: boolean;
  ratings: number;
  playersOnline: string;
  requiresUserId: boolean;
  requiresServerId: boolean;
  serverOptions?: string[];
  denominations: Denomination[];
};

export type PaymentMethod = {
  id: string;
  category: 'E-Wallet' | 'Virtual Account' | 'QRIS' | 'Convenience Store' | 'Card' | 'Credit';
  name: string;
  provider: string;
  feeFlat: number;
  feePercent: number;
  instructions: string;
  active: boolean;
};

export type OrderStatus = 'pending' | 'paid' | 'processing' | 'completed' | 'failed' | 'refunded' | 'expired';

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
  denominationId: string;
  denominationName: string;
  quantity: number;
  price: number;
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
  paymentMethodId: string;
  paymentMethodName: string;
  promoCode?: string;
  contactEmail: string;
  createdAt: string;
  updatedAt: string;
  gameId?: string;
  gameTitle?: string;
  userId?: string;
  serverId?: string;
};

export type PromoCode = {
  id: string;
  code: string;
  type: 'percent' | 'flat';
  value: number;
  minSpend: number;
  maxDiscount?: number;
  usageLimit: number;
  usedCount: number;
  active: boolean;
  expiresAt?: string;
};

export type AdminStats = {
  revenue: number;
  orders: number;
  completedOrders: number;
  pendingOrders: number;
  customers: number;
  revenueByDay: { date: string; total: number }[];
  topGames: { gameId: string; title: string; icon: string; orders: number; revenue: number }[];
  recentOrders: Order[];
};
