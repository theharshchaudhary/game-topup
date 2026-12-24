import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useSettings } from './settings-context';
import type { CartItem } from './types';

// Versioned: carts saved by the old demo point at items that no longer exist.
const CART_KEY = 'topup_cart_v2';

interface CartContextValue {
  items: CartItem[];
  addItem: (item: Omit<CartItem, 'id'>) => void;
  removeItem: (id: string) => void;
  updateQuantity: (id: string, qty: number) => void;
  /** Replaces stale prices with the ones the server just quoted. */
  updatePrices: (prices: Map<string, number>) => void;
  clear: () => void;
  subtotal: number;
  count: number;
  isOpen: boolean;
  setOpen: (open: boolean) => void;
}

const CartContext = createContext<CartContextValue | null>(null);

function loadCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(CART_KEY);
    return raw ? (JSON.parse(raw) as CartItem[]) : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(loadCart);
  const [isOpen, setOpen] = useState(false);
  const { maxQuantity } = useSettings().settings.catalog;

  useEffect(() => {
    localStorage.setItem(CART_KEY, JSON.stringify(items));
  }, [items]);

  const addItem = (item: Omit<CartItem, 'id'>) => {
    setItems((prev) => {
      const existing = prev.find(
        (x) => x.denominationId === item.denominationId && x.userId === item.userId && x.serverId === item.serverId
      );
      if (existing) {
        return prev.map((x) => (x.id === existing.id ? { ...x, quantity: Math.min(maxQuantity, x.quantity + item.quantity) } : x));
      }
      return [...prev, { ...item, id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6) }];
    });
    setOpen(true);
  };

  const removeItem = (id: string) => setItems((prev) => prev.filter((x) => x.id !== id));

  const updateQuantity = (id: string, qty: number) => {
    if (qty < 1 || qty > maxQuantity) return;
    setItems((prev) => prev.map((x) => (x.id === id ? { ...x, quantity: qty } : x)));
  };

  const updatePrices = (prices: Map<string, number>) =>
    setItems((prev) => {
      const changed = prev.some((x) => (prices.get(x.denominationId) ?? x.price) !== x.price);
      return changed ? prev.map((x) => ({ ...x, price: prices.get(x.denominationId) ?? x.price })) : prev;
    });

  const clear = () => setItems([]);

  const subtotal = items.reduce((s, x) => s + x.price * x.quantity, 0);
  const count = items.reduce((s, x) => s + x.quantity, 0);

  return (
    <CartContext.Provider value={{ items, addItem, removeItem, updateQuantity, updatePrices, clear, subtotal, count, isOpen, setOpen }}>
      {children}
    </CartContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
