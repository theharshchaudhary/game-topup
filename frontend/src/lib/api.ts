import type { AdminStats, Game, Order, OrderStatus, PaymentMethod, PromoCode } from './types';
import { seedGames, seedPaymentMethods } from './seed';
import { uid } from './format';

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '';
const USE_MOCK = !API_BASE;

async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}/api${path}`, {
    headers: { 'Content-Type': 'application/json', Accept: 'application/json', ...options?.headers },
    ...options,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new Error((body as { message?: string } | null)?.message ?? `Request failed (${res.status})`);
  }
  return res.json() as Promise<T>;
}

const LS = {
  games: 'topup_games',
  orders: 'topup_orders',
  promos: 'topup_promos',
  payments: 'topup_payments',
};

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write<T>(key: string, value: T): void {
  localStorage.setItem(key, JSON.stringify(value));
}

const seedPromos: PromoCode[] = [
  { id: 'promo-newyear', code: 'NEWYEAR', type: 'percent', value: 10, minSpend: 50000, maxDiscount: 25000, usageLimit: 500, usedCount: 132, active: true, expiresAt: '2026-01-31' },
  { id: 'promo-mlbb5', code: 'MLBB5', type: 'flat', value: 5000, minSpend: 40000, usageLimit: 1000, usedCount: 486, active: true },
  { id: 'promo-weekend', code: 'WEEKEND', type: 'percent', value: 5, minSpend: 0, maxDiscount: 10000, usageLimit: 0, usedCount: 2103, active: true },
];

const seedOrders: Order[] = (() => {
  const statuses: OrderStatus[] = ['completed', 'completed', 'completed', 'processing', 'paid', 'pending', 'completed', 'failed', 'completed', 'processing', 'completed', 'pending'];
  const pick = <T,>(arr: T[], i: number): T => arr[i % arr.length];
  return statuses.map((status, i) => {
    const game = pick(seedGames, i);
    const d = pick(game.denominations.filter((x) => x.active), i);
    const qty = (i % 3) + 1;
    const subtotal = d.price * qty;
    const pm = pick(seedPaymentMethods, i + 2);
    const fee = pm.feeFlat + Math.round((subtotal * pm.feePercent) / 100);
    const now = Date.now() - (i + 1) * 3600_000 * (3 + i);
    return {
      id: uid(),
      reference: `INV-2026${String(1000 + i)}`,
      status,
      items: [{ denominationId: d.id, denominationName: d.name, quantity: qty, price: d.price }],
      subtotal,
      fee,
      discount: i % 4 === 0 ? Math.round(subtotal * 0.05) : 0,
      total: subtotal + fee - (i % 4 === 0 ? Math.round(subtotal * 0.05) : 0),
      paymentMethodId: pm.id,
      paymentMethodName: pm.name,
      promoCode: i % 4 === 0 ? 'WEEKEND' : undefined,
      contactEmail: `player${i + 1}@mail.com`,
      createdAt: new Date(now).toISOString(),
      updatedAt: new Date(now + 600_000).toISOString(),
      gameId: game.id,
      gameTitle: game.title,
      userId: String(12345678 + i * 4321),
      serverId: game.requiresServerId ? pick(game.serverOptions ?? ['2001'], i) : undefined,
    } satisfies Order;
  });
})();

function ensureSeed(): void {
  if (!localStorage.getItem(LS.games)) write(LS.games, seedGames);
  if (!localStorage.getItem(LS.orders)) write(LS.orders, seedOrders);
  if (!localStorage.getItem(LS.promos)) write(LS.promos, seedPromos);
  if (!localStorage.getItem(LS.payments)) write(LS.payments, seedPaymentMethods);
}

export const api = {
  // ---- Storefront ----
  async listGames(): Promise<Game[]> {
    if (USE_MOCK) {
      ensureSeed();
      return read<Game[]>(LS.games, []).filter((g) => g.active);
    }
    return apiFetch<Game[]>('/games');
  },

  async getGame(slug: string): Promise<Game | undefined> {
    if (USE_MOCK) {
      ensureSeed();
      return read<Game[]>(LS.games, []).find((g) => g.slug === slug && g.active);
    }
    return apiFetch<Game>(`/games/${slug}`);
  },

  async listPaymentMethods(): Promise<PaymentMethod[]> {
    if (USE_MOCK) {
      ensureSeed();
      return read<PaymentMethod[]>(LS.payments, []).filter((p) => p.active);
    }
    return apiFetch<PaymentMethod[]>('/payment-methods');
  },

  async validatePromo(code: string, subtotal: number): Promise<{ valid: boolean; discount: number; message: string; promo?: PromoCode }> {
    if (USE_MOCK) {
      ensureSeed();
      const promo = read<PromoCode[]>(LS.promos, []).find((p) => p.code.toUpperCase() === code.toUpperCase() && p.active);
      if (!promo) return { valid: false, discount: 0, message: 'Promo code not found or inactive.' };
      if (promo.expiresAt && new Date(promo.expiresAt) < new Date()) return { valid: false, discount: 0, message: 'This promo has expired.' };
      if (promo.usageLimit > 0 && promo.usedCount >= promo.usageLimit) return { valid: false, discount: 0, message: 'This promo has reached its usage limit.' };
      if (subtotal < promo.minSpend) return { valid: false, discount: 0, message: `Minimum spend of Rp ${promo.minSpend.toLocaleString('id-ID')} required.` };
      let discount = promo.type === 'percent' ? Math.round((subtotal * promo.value) / 100) : promo.value;
      if (promo.maxDiscount) discount = Math.min(discount, promo.maxDiscount);
      return { valid: true, discount, message: `Promo ${promo.code} applied!`, promo };
    }
    return apiFetch('/promos/validate', { method: 'POST', body: JSON.stringify({ code, subtotal }) });
  },

  async createOrder(payload: {
    items: { denominationId: string; gameId: string; quantity: number; userId: string; serverId?: string }[];
    paymentMethodId: string;
    contactEmail: string;
    promoCode?: string;
  }): Promise<Order> {
    if (USE_MOCK) {
      ensureSeed();
      const games = read<Game[]>(LS.games, []);
      const payments = read<PaymentMethod[]>(LS.payments, []);
      const promos = read<PromoCode[]>(LS.promos, []);
      const pm = payments.find((p) => p.id === payload.paymentMethodId);
      if (!pm) throw new Error('Invalid payment method.');

      let subtotal = 0;
      const items: Order['items'] = [];
      let gameTitle: string | undefined;
      let userId: string | undefined;
      let serverId: string | undefined;
      for (const item of payload.items) {
        const game = games.find((g) => g.id === item.gameId);
        const d = game?.denominations.find((x) => x.id === item.denominationId && x.active);
        if (!game || !d) throw new Error('A selected item is no longer available.');
        subtotal += d.price * item.quantity;
        items.push({ denominationId: d.id, denominationName: d.name, quantity: item.quantity, price: d.price });
        gameTitle = game.title;
        userId = item.userId;
        serverId = item.serverId;
      }
      const fee = pm.feeFlat + Math.round((subtotal * pm.feePercent) / 100);
      let discount = 0;
      let promoCode: string | undefined;
      if (payload.promoCode) {
        const promo = promos.find((p) => p.code.toUpperCase() === payload.promoCode!.toUpperCase() && p.active);
        if (promo && subtotal >= promo.minSpend) {
          discount = promo.type === 'percent' ? Math.round((subtotal * promo.value) / 100) : promo.value;
          if (promo.maxDiscount) discount = Math.min(discount, promo.maxDiscount);
          promoCode = promo.code;
          promo.usedCount += 1;
          write(LS.promos, promos);
        }
      }
      const order: Order = {
        id: uid(),
        reference: `INV-${new Date().getFullYear()}${Math.floor(1000 + Math.random() * 9000)}`,
        status: 'pending',
        items,
        subtotal,
        fee,
        discount,
        total: subtotal + fee - discount,
        paymentMethodId: pm.id,
        paymentMethodName: pm.name,
        promoCode,
        contactEmail: payload.contactEmail,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        gameId: payload.items[0]?.gameId,
        gameTitle,
        userId,
        serverId,
      };
      const orders = read<Order[]>(LS.orders, []);
      orders.unshift(order);
      write(LS.orders, orders);
      return order;
    }
    return apiFetch<Order>('/orders', { method: 'POST', body: JSON.stringify(payload) });
  },

  async getOrder(reference: string): Promise<Order | undefined> {
    if (USE_MOCK) {
      ensureSeed();
      return read<Order[]>(LS.orders, []).find((o) => o.reference.toLowerCase() === reference.toLowerCase());
    }
    return apiFetch<Order>(`/orders/${reference}`);
  },

  // ---- Admin ----
  async adminStats(): Promise<AdminStats> {
    if (USE_MOCK) {
      ensureSeed();
      const orders = read<Order[]>(LS.orders, []);
      const games = read<Game[]>(LS.games, []);
      const completed = orders.filter((o) => o.status === 'completed');
      const revenue = completed.reduce((s, o) => s + o.total, 0);
      const emails = new Set(orders.map((o) => o.contactEmail));

      const byDay = new Map<string, number>();
      for (let i = 6; i >= 0; i--) {
        const day = new Date(Date.now() - i * 86400_000).toISOString().slice(0, 10);
        byDay.set(day, 0);
      }
      for (const o of completed) {
        const day = o.createdAt.slice(0, 10);
        if (byDay.has(day)) byDay.set(day, (byDay.get(day) ?? 0) + o.total);
      }

      const gameAgg = new Map<string, { orders: number; revenue: number }>();
      for (const o of orders) {
        if (!o.gameId) continue;
        const cur = gameAgg.get(o.gameId) ?? { orders: 0, revenue: 0 };
        cur.orders += 1;
        cur.revenue += o.total;
        gameAgg.set(o.gameId, cur);
      }
      const topGames = [...gameAgg.entries()]
        .map(([gameId, agg]) => {
          const g = games.find((x) => x.id === gameId);
          return { gameId, title: g?.title ?? 'Unknown', icon: g?.iconImage ?? '', ...agg };
        })
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 5);

      return {
        revenue,
        orders: orders.length,
        completedOrders: completed.length,
        pendingOrders: orders.filter((o) => o.status === 'pending' || o.status === 'processing').length,
        customers: emails.size,
        revenueByDay: [...byDay.entries()].map(([date, total]) => ({ date, total })),
        topGames,
        recentOrders: orders.slice(0, 6),
      };
    }
    return apiFetch<AdminStats>('/admin/stats');
  },

  async adminListGames(): Promise<Game[]> {
    if (USE_MOCK) {
      ensureSeed();
      return read<Game[]>(LS.games, []);
    }
    return apiFetch<Game[]>('/admin/games');
  },

  async adminSaveGame(game: Game): Promise<Game> {
    if (USE_MOCK) {
      ensureSeed();
      const games = read<Game[]>(LS.games, []);
      const idx = games.findIndex((g) => g.id === game.id);
      if (idx >= 0) games[idx] = game;
      else games.unshift(game);
      write(LS.games, games);
      return game;
    }
    return apiFetch<Game>('/admin/games', { method: 'POST', body: JSON.stringify(game) });
  },

  async adminDeleteGame(id: string): Promise<void> {
    if (USE_MOCK) {
      ensureSeed();
      write(LS.games, read<Game[]>(LS.games, []).filter((g) => g.id !== id));
      return;
    }
    return apiFetch<void>(`/admin/games/${id}`, { method: 'DELETE' });
  },

  async adminListOrders(): Promise<Order[]> {
    if (USE_MOCK) {
      ensureSeed();
      return read<Order[]>(LS.orders, []);
    }
    return apiFetch<Order[]>('/admin/orders');
  },

  async adminUpdateOrderStatus(id: string, status: OrderStatus): Promise<void> {
    if (USE_MOCK) {
      ensureSeed();
      const orders = read<Order[]>(LS.orders, []);
      const order = orders.find((o) => o.id === id);
      if (order) {
        order.status = status;
        order.updatedAt = new Date().toISOString();
        write(LS.orders, orders);
      }
      return;
    }
    return apiFetch(`/admin/orders/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
  },

  async adminDeleteOrder(id: string): Promise<void> {
    if (USE_MOCK) {
      ensureSeed();
      write(LS.orders, read<Order[]>(LS.orders, []).filter((o) => o.id !== id));
      return;
    }
    return apiFetch<void>(`/admin/orders/${id}`, { method: 'DELETE' });
  },

  async adminListPromos(): Promise<PromoCode[]> {
    if (USE_MOCK) {
      ensureSeed();
      return read<PromoCode[]>(LS.promos, []);
    }
    return apiFetch<PromoCode[]>('/admin/promos');
  },

  async adminSavePromo(promo: PromoCode): Promise<PromoCode> {
    if (USE_MOCK) {
      ensureSeed();
      const promos = read<PromoCode[]>(LS.promos, []);
      const idx = promos.findIndex((p) => p.id === promo.id);
      if (idx >= 0) promos[idx] = promo;
      else promos.unshift(promo);
      write(LS.promos, promos);
      return promo;
    }
    return apiFetch<PromoCode>('/admin/promos', { method: 'POST', body: JSON.stringify(promo) });
  },

  async adminDeletePromo(id: string): Promise<void> {
    if (USE_MOCK) {
      ensureSeed();
      write(LS.promos, read<PromoCode[]>(LS.promos, []).filter((p) => p.id !== id));
      return;
    }
    return apiFetch<void>(`/admin/promos/${id}`, { method: 'DELETE' });
  },

  async adminListPaymentMethods(): Promise<PaymentMethod[]> {
    if (USE_MOCK) {
      ensureSeed();
      return read<PaymentMethod[]>(LS.payments, []);
    }
    return apiFetch<PaymentMethod[]>('/admin/payment-methods');
  },

  async adminSavePaymentMethod(pm: PaymentMethod): Promise<PaymentMethod> {
    if (USE_MOCK) {
      ensureSeed();
      const payments = read<PaymentMethod[]>(LS.payments, []);
      const idx = payments.findIndex((p) => p.id === pm.id);
      if (idx >= 0) payments[idx] = pm;
      else payments.unshift(pm);
      write(LS.payments, payments);
      return pm;
    }
    return apiFetch<PaymentMethod>('/admin/payment-methods', { method: 'POST', body: JSON.stringify(pm) });
  },
};
