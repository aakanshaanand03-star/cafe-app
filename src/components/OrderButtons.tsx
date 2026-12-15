"use client";

import { Check, Minus, Plus, ShoppingBag } from "lucide-react";
import { useCart, type CartItem } from "@/lib/cart";

type Dish = Omit<CartItem, "qty">;

/**
 * Dishes are only ever added to the cart; ordering (and choosing how to pay) happens in the cart.
 * Once the dish is in the cart, "View cart" opens it.
 */
export function OrderButtons({ dish, size = "lg" }: { dish: Dish; size?: "lg" | "sm" }) {
  const cart = useCart();
  const qty = cart.items.find((i) => i.id === dish.id)?.qty ?? 0;

  if (size === "lg") {
    return (
      <>
        <button
          onClick={() => cart.add(dish)}
          className="flex items-center gap-2 rounded-full bg-honey px-6 py-3 text-sm font-medium text-espresso transition-transform hover:scale-105 active:scale-95"
        >
          {qty > 0 && <Check className="h-4 w-4" />}
          {qty > 0 ? `In cart (${qty}) · Add more` : "Add to my cart"}
        </button>
        {qty > 0 && (
          <button
            onClick={() => cart.setOpen(true)}
            className="flex items-center gap-2 rounded-full border border-latte/30 px-6 py-3 text-sm text-cream transition-colors hover:border-honey hover:text-honey"
          >
            <ShoppingBag className="h-4 w-4" /> View cart
          </button>
        )}
      </>
    );
  }

  return (
    <div className="flex items-center gap-2">
      {qty === 0 ? (
        <button
          onClick={() => cart.add(dish)}
          aria-label={`Add ${dish.name} to cart`}
          className="flex h-9 items-center gap-1.5 rounded-full bg-honey px-4 text-xs font-semibold text-espresso transition-transform hover:scale-105 active:scale-95"
        >
          <Plus className="h-3.5 w-3.5" /> Add to cart
        </button>
      ) : (
        <div className="flex h-9 items-center rounded-full bg-honey text-espresso">
          <button
            onClick={() => cart.setQty(dish.id, qty - 1)}
            aria-label={`Remove one ${dish.name}`}
            className="grid h-9 w-9 place-items-center rounded-full hover:bg-black/10"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <span className="min-w-5 text-center text-sm font-semibold" aria-live="polite">
            {qty}
          </span>
          <button
            onClick={() => cart.add(dish)}
            aria-label={`Add one more ${dish.name}`}
            className="grid h-9 w-9 place-items-center rounded-full hover:bg-black/10"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
