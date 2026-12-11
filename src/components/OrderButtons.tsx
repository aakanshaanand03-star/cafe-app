"use client";

import { ChefHat, Check, Minus, Plus } from "lucide-react";
import type { ReactNode } from "react";
import { useCart, type CartItem } from "@/lib/cart";
import { whatsappOrderLink } from "@/lib/whatsapp";
import { WhatsAppIcon } from "@/components/CartDrawer";
import { useTable } from "@/lib/table";

type Dish = Omit<CartItem, "qty">;

/**
 * "Add to my cart" puts the dish in the cart list.
 * "Order now" orders just this dish straight away on WhatsApp; at a table it adds the dish
 * and opens the cart, where the order goes to the kitchen.
 */
export function OrderButtons({ dish, size = "lg" }: { dish: Dish; size?: "lg" | "sm" }) {
  const cart = useCart();
  const table = useTable();
  const qty = cart.items.find((i) => i.id === dish.id)?.qty ?? 0;
  const orderHref = whatsappOrderLink(cart.cafe.phone, cart.cafe.name, [
    { name: dish.name, price: dish.price, qty: 1 },
  ]);
  const orderNow = { dish, size, href: orderHref, atTable: table != null };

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
        <OrderNow
          {...orderNow}
          className="flex items-center gap-2 rounded-full border border-latte/30 px-6 py-3 text-sm text-cream transition-colors hover:border-[#25D366] hover:text-[#25D366]"
        >
          Order now
        </OrderNow>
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
      <OrderNow
        {...orderNow}
        className="flex h-9 items-center gap-1.5 rounded-full border border-latte/25 px-3.5 text-xs text-cream transition-colors hover:border-[#25D366] hover:text-[#25D366]"
      >
        Order now
      </OrderNow>
    </div>
  );
}

/** At a table, adds the dish (if needed) and opens the cart to send it to the kitchen; otherwise orders on WhatsApp. */
function OrderNow({
  dish,
  size,
  href,
  atTable,
  className,
  children,
}: {
  dish: Dish;
  size: "lg" | "sm";
  href: string;
  atTable: boolean;
  className: string;
  children: ReactNode;
}) {
  const cart = useCart();
  const icon = size === "lg" ? "h-4 w-4" : "h-3.5 w-3.5";
  if (atTable) {
    return (
      <button
        onClick={() => {
          if (!cart.items.some((i) => i.id === dish.id)) cart.add(dish);
          cart.setOpen(true);
        }}
        aria-label={`Order ${dish.name} now`}
        className={className}
      >
        <ChefHat className={icon} /> {children}
      </button>
    );
  }
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Order ${dish.name} now on WhatsApp`}
      className={className}
    >
      <WhatsAppIcon className={icon} /> {children}
    </a>
  );
}
