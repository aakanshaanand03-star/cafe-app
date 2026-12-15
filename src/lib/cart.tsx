"use client";

import { createContext, useCallback, useContext, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import type { Offer } from "@/lib/types";
import { evaluateCoupon, type CouponResult } from "@/lib/coupons";

export type CartItem = { id: string; name: string; price: number; isVeg: boolean; image: string | null; qty: number };
type NewItem = Omit<CartItem, "qty">;
/** What the menu says right now about each dish a customer can order. */
export type LiveDish = { id: string; name: string; price: number };

type CartContextValue = {
  items: CartItem[];
  count: number;
  /** Sum of the items before any coupon. */
  subtotal: number;
  /** What the customer pays: subtotal minus the coupon discount. */
  total: number;
  /** The code the customer applied (kept across refreshes), and whether it still works for this cart. */
  couponCode: string | null;
  coupon: CouponResult | null;
  /** Checks a code; saves it only if it works right now. */
  applyCoupon: (code: string) => CouponResult;
  removeCoupon: () => void;
  isOpen: boolean;
  setOpen: (open: boolean) => void;
  add: (item: NewItem) => void;
  setQty: (id: string, qty: number) => void;
  clear: () => void;
  /** Increments each time something is added, so the cart icon can bounce. */
  addedTick: number;
  lastAdded: string | null;
  cafe: { id: string; name: string; phone: string | null; upiId: string | null };
};

const CartContext = createContext<CartContextValue | null>(null);
const EMPTY: CartItem[] = [];

/** A value kept in localStorage so it survives refreshes; React subscribes to it as an external store. */
function localStore<T>(key: string, fallback: T) {
  let cache: { value: T } | null = null;
  const listeners = new Set<() => void>();
  const read = (): T => {
    if (cache) return cache.value;
    try {
      const raw = localStorage.getItem(key);
      cache = { value: raw == null ? fallback : JSON.parse(raw) };
    } catch {
      cache = { value: fallback };
    }
    return cache.value;
  };
  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    get: read,
    set(update: (prev: T) => T) {
      cache = { value: update(read()) };
      localStorage.setItem(key, JSON.stringify(cache.value));
      listeners.forEach((l) => l());
    },
  };
}

const store = localStore<CartItem[]>("cafe-cart-v1", EMPTY);
const couponStore = localStore<string | null>("cafe-coupon-v1", null);

export function CartProvider({
  children,
  cafe,
  offers,
  menu,
}: {
  children: ReactNode;
  cafe: { id: string; name: string; phone: string | null; upiId: string | null };
  offers: Offer[];
  /** Dishes on sale now. A saved cart follows it: new prices apply, and sold-out or removed dishes drop out. */
  menu: LiveDish[];
}) {
  const saved = useSyncExternalStore(store.subscribe, store.get, () => EMPTY);
  const items = useMemo(() => {
    const live = new Map(menu.map((d) => [d.id, d]));
    return saved.flatMap((i) => {
      const dish = live.get(i.id);
      return dish ? [{ ...i, name: dish.name, price: dish.price }] : [];
    });
  }, [saved, menu]);
  const couponCode = useSyncExternalStore(couponStore.subscribe, couponStore.get, () => null);
  const [isOpen, setOpen] = useState(false);
  const [addedTick, setAddedTick] = useState(0);
  const [lastAdded, setLastAdded] = useState<string | null>(null);

  const add = useCallback((item: NewItem) => {
    store.set((prev) => {
      const existing = prev.find((i) => i.id === item.id);
      return existing
        ? prev.map((i) => (i.id === item.id ? { ...i, qty: i.qty + 1 } : i))
        : [...prev, { ...item, qty: 1 }];
    });
    setAddedTick((t) => t + 1);
    setLastAdded(item.name);
  }, []);

  const setQty = useCallback((id: string, qty: number) => {
    store.set((prev) =>
      qty <= 0 ? prev.filter((i) => i.id !== id) : prev.map((i) => (i.id === id ? { ...i, qty } : i)),
    );
  }, []);

  const clear = useCallback(() => {
    store.set(() => []);
    couponStore.set(() => null);
  }, []);

  const applyCoupon = useCallback(
    (code: string) => {
      const result = evaluateCoupon(code, offers, items);
      if (result.ok) couponStore.set(() => result.offer.code);
      return result;
    },
    [offers, items],
  );
  const removeCoupon = useCallback(() => couponStore.set(() => null), []);

  // Re-checked on every cart change, so the discount follows the items (and the clock).
  const coupon = useMemo(
    () => (couponCode && items.length ? evaluateCoupon(couponCode, offers, items) : null),
    [couponCode, items, offers],
  );

  const value = useMemo(() => {
    const subtotal = items.reduce((n, i) => n + i.qty * i.price, 0);
    return {
      items,
      count: items.reduce((n, i) => n + i.qty, 0),
      subtotal,
      total: subtotal - (coupon?.ok ? coupon.discount : 0),
      couponCode,
      coupon,
      applyCoupon,
      removeCoupon,
      isOpen,
      setOpen,
      add,
      setQty,
      clear,
      addedTick,
      lastAdded,
      cafe,
    };
  }, [items, coupon, couponCode, applyCoupon, removeCoupon, isOpen, add, setQty, clear, addedTick, lastAdded, cafe]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside <CartProvider>");
  return ctx;
}
