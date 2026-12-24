import type {
  AdminGame,
  AdminStats,
  AdminUser,
  ContentPage,
  EmailLog,
  Game,
  Order,
  OrderLine,
  OrderStatus,
  Paginated,
  PaymentMethod,
  PromoCode,
  Quote,
  SeoData,
  SettingsGroup,
  SettingValue,
  StoreSettings,
} from './types';

/** Empty means the API is on this same domain, which is the normal setup. */
const API_BASE = ((import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '').replace(/\/+$/, '');
const TOKEN_KEY = 'topup_admin_token';

/** Fired when the server rejects the admin token, so the panel can show the login form. */
export const SIGNED_OUT_EVENT = 'topup:signed-out';

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    /** Validation messages by field name. */
    readonly errors: Record<string, string[]> = {}
  ) {
    super(message);
  }
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.';
}

/** Uploaded images are stored as site paths, which need the API domain when hosted apart. */
export function assetUrl(path: string): string {
  return path.startsWith('/') ? API_BASE + path : path;
}

export const adminToken = {
  exists: () => sessionStorage.getItem(TOKEN_KEY) !== null,
  set: (token: string) => sessionStorage.setItem(TOKEN_KEY, token),
  clear: () => sessionStorage.removeItem(TOKEN_KEY),
};

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  const isAdmin = path.startsWith('/admin');
  const token = sessionStorage.getItem(TOKEN_KEY);
  if (isAdmin && token) headers.Authorization = `Bearer ${token}`;
  const isForm = body instanceof FormData;
  if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json';

  let res: Response;
  try {
    res = await fetch(`${API_BASE}/api${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
    });
  } catch {
    throw new ApiError('Could not reach the server. Check your connection and try again.', 0);
  }
  if (res.status === 204) return undefined as T;

  const data: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 401 && isAdmin) {
      adminToken.clear();
      window.dispatchEvent(new Event(SIGNED_OUT_EVENT));
    }
    const { message, errors } = (data ?? {}) as { message?: string; errors?: Record<string, string[]> };
    const text =
      res.status === 429 ? 'Too many requests. Please wait a moment and try again.' : Object.values(errors ?? {})[0]?.[0] ?? message;
    throw new ApiError(text || `Request failed (${res.status})`, res.status, errors);
  }
  if (data === null) throw new ApiError('The server sent an unexpected response.', res.status);
  return data as T;
}

const get = <T>(path: string) => request<T>('GET', path);
const seg = encodeURIComponent;

/** Creates when the record has no id yet, otherwise updates. */
const save = <T extends { id: string }>(path: string, record: T) =>
  record.id ? request<T>('PUT', `${path}/${seg(record.id)}`, record) : request<T>('POST', path, record);

export const api = {
  // ---- Storefront ----
  settings: () => get<StoreSettings>('/settings'),
  seo: (path: string) => get<SeoData>(`/seo?path=${seg(path)}`),
  listGames: () => get<Game[]>('/games'),
  getGame: (slug: string) => get<Game>(`/games/${seg(slug)}`),
  getPage: (slug: string) => get<{ slug: string; title: string; html: string; updatedAt: string }>(`/pages/${seg(slug)}`),
  listPaymentMethods: () => get<PaymentMethod[]>('/payment-methods'),
  quote: (payload: { items: OrderLine[]; paymentMethodId?: string; promoCode?: string }) =>
    request<Quote>('POST', '/checkout/quote', payload),
  createOrder: (payload: { items: OrderLine[]; paymentMethodId: string; contactEmail: string; promoCode?: string; expectedTotal: number }) =>
    request<Order>('POST', '/orders', payload),
  getOrder: (reference: string) => get<Order>(`/orders/${seg(reference)}`),

  // ---- Admin ----
  adminLogin: (email: string, password: string) =>
    request<{ token: string; user: AdminUser }>('POST', '/admin/login', { email, password }),
  adminLogout: () => request<void>('POST', '/admin/logout'),
  adminMe: () => get<AdminUser>('/admin/me'),
  adminUpdateMe: (payload: { name: string; email: string; currentPassword: string; newPassword: string }) =>
    request<AdminUser>('PUT', '/admin/me', payload),
  adminStats: () => get<AdminStats>('/admin/stats'),

  adminListGames: () => get<AdminGame[]>('/admin/games'),
  adminSaveGame: (game: AdminGame) => save('/admin/games', game),
  adminDeleteGame: (id: string) => request<void>('DELETE', `/admin/games/${seg(id)}`),

  adminListOrders: (query: { page: number; status: string; search: string }) =>
    get<Paginated<Order>>(`/admin/orders?${new URLSearchParams({ page: String(query.page), status: query.status, search: query.search })}`),
  adminUpdateOrderStatus: (id: string, status: OrderStatus) => request<Order>('PATCH', `/admin/orders/${seg(id)}/status`, { status }),
  adminDeleteOrder: (id: string) => request<void>('DELETE', `/admin/orders/${seg(id)}`),

  adminListPromos: () => get<PromoCode[]>('/admin/promos'),
  adminSavePromo: (promo: PromoCode) => save('/admin/promos', promo),
  adminDeletePromo: (id: string) => request<void>('DELETE', `/admin/promos/${seg(id)}`),

  adminListPaymentMethods: () => get<PaymentMethod[]>('/admin/payment-methods'),
  adminSavePaymentMethod: (method: PaymentMethod) => save('/admin/payment-methods', method),
  adminDeletePaymentMethod: (id: string) => request<void>('DELETE', `/admin/payment-methods/${seg(id)}`),

  adminListPages: () => get<ContentPage[]>('/admin/pages'),
  adminSavePage: (page: ContentPage) => save('/admin/pages', page),
  adminDeletePage: (id: string) => request<void>('DELETE', `/admin/pages/${seg(id)}`),

  adminSettings: () => get<SettingsGroup[]>('/admin/settings'),
  adminSaveSettings: (group: string, values: Record<string, SettingValue>) =>
    request<SettingsGroup>('PUT', `/admin/settings/${seg(group)}`, values),
  adminTestMail: (to: string) => request<{ message: string }>('POST', '/admin/mail/test', { to }),
  adminMailLogs: () => get<EmailLog[]>('/admin/mail/logs'),
  adminIndexing: () => get<{ sitemapUrl: string; robotsUrl: string; pageCount: number }>('/admin/indexing'),
  adminSubmitIndexing: () => request<{ message: string }>('POST', '/admin/indexing/submit'),
  adminUpload: (file: File) => {
    const form = new FormData();
    form.append('file', file);
    return request<{ url: string }>('POST', '/admin/uploads', form);
  },
};
