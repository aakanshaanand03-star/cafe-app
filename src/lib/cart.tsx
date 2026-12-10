"use client";

import { createContext, useCallback, useContext, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";

export type CartItem = { id: string; name: string; price: number; isVeg: boolean; image: string | null; qty: number };
type NewItem = Omit<CartItem, "qty">;

type CartContextValue = {
  items: CartItem[];
  count: number;
  total: number;
  isOpen: boolean;
  setOpen: (open: boolean) => void;
  add: (item: NewItem) => void;
  setQty: (id: string, qty: number) => void;
  clear: () => void;
  /** Increments each time something is added, so the cart icon can bounce. */
  addedTick: number;
  lastAdded: string | null;
  cafe: { name: string; phone: string | null };
};

const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = "cafe-cart-v1";
const EMPTY: CartItem[] = [];

/** The cart lives in localStorage so it survives refreshes; React subscribes to it as an external store. */
const store = (() => {
  let cache: CartItem[] | null = null;
  const listeners = new Set<() => void>();
  const read = (): CartItem[] => {
    if (cache) return cache;
    try {
      cache = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
    } catch {
      cache = [];
    }
    return cache!;
  };
  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    get: read,
    set(update: (prev: CartItem[]) => CartItem[]) {
      cache = update(read());
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cache));
      listeners.forEach((l) => l());
    },
  };
})();

export function CartProvider({ children, cafe }: { children: ReactNode; cafe: { name: string; phone: string | null } }) {
  const items = useSyncExternalStore(store.subscribe, store.get, () => EMPTY);
  const [isOpen, setOpen] = useState(false);
  const [addedTick, setAddedTick] = useState(0);
  const [lastAdded, setLastAdded] = useState<string | null>(null);

  const add = useCallback((item: NewItem) => {
    store.set((prev) => {
      const existing = prev.find((i) => i.id === item.id);
      return existing ? prev.map((i) => (i.id === item.id ? { ...i, qty: i.qty + 1 } : i)) : [...prev, { ...item, qty: 1 }];
    });
    setAddedTick((t) => t + 1);
    setLastAdded(item.name);
  }, []);

  const setQty = useCallback((id: string, qty: number) => {
    store.set((prev) => (qty <= 0 ? prev.filter((i) => i.id !== id) : prev.map((i) => (i.id === id ? { ...i, qty } : i))));
  }, []);

  const clear = useCallback(() => store.set(() => []), []);

  const value = useMemo(
    () => ({
      items,
      count: items.reduce((n, i) => n + i.qty, 0),
      total: items.reduce((n, i) => n + i.qty * i.price, 0),
      isOpen,
      setOpen,
      add,
      setQty,
      clear,
      addedTick,
      lastAdded,
      cafe,
    }),
    [items, isOpen, add, setQty, clear, addedTick, lastAdded, cafe],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside <CartProvider>");
  return ctx;
}
