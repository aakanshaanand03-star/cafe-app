"use client";

import { useEffect, useState, type FormEvent } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, ChefHat, CheckCircle2, Loader2, Minus, Plus, ShoppingBag, TicketPercent, Trash2, X } from "lucide-react";
import { useCart } from "@/lib/cart";
import { formatPrice, whatsappOrderLink } from "@/lib/whatsapp";
import { useTable } from "@/lib/table";
import { getPublicSupabase } from "@/lib/supabase-browser";

function VegMark({ veg }: { veg: boolean }) {
  return (
    <span className={`grid h-3.5 w-3.5 shrink-0 place-items-center rounded-[2px] border ${veg ? "border-veg" : "border-nonveg"}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${veg ? "bg-veg" : "bg-nonveg"}`} />
    </span>
  );
}

/** Paste a code from Today's offers; shows what it saves, or why it can't be used right now. */
function CouponBox() {
  const { couponCode, coupon, applyCoupon, removeCoupon } = useCart();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const result = applyCoupon(code);
    if (result.ok) {
      setCode("");
      setError(null);
    } else {
      setError(result.reason);
    }
  };

  if (couponCode && coupon) {
    return (
      <div
        className={`flex items-start gap-3 rounded-2xl border px-4 py-3 text-sm ${coupon.ok ? "border-veg/40 bg-veg/10" : "border-honey/40 bg-honey/10"}`}
      >
        {coupon.ok ? (
          <TicketPercent className="mt-0.5 h-4 w-4 shrink-0 text-veg" />
        ) : (
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-honey" />
        )}
        <div className="min-w-0 flex-1">
          <p className="font-mono tracking-widest text-foam">{couponCode}</p>
          <p className="text-xs text-latte/70">
            {coupon.ok ? `${coupon.note} · you save ${formatPrice(coupon.discount)}` : coupon.reason}
          </p>
        </div>
        <button onClick={removeCoupon} aria-label={`Remove coupon ${couponCode}`} className="rounded-full p-1 text-latte/60 hover:text-foam">
          <X className="h-4 w-4" />
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit}>
      <div className="flex gap-2">
        <input
          value={code}
          onChange={(e) => {
            setCode(e.target.value.toUpperCase());
            setError(null);
          }}
          placeholder="Coupon code"
          aria-label="Coupon code"
          autoComplete="off"
          spellCheck={false}
          className="min-w-0 flex-1 rounded-full border border-dashed border-latte/25 bg-transparent px-4 py-2.5 font-mono text-sm tracking-widest text-foam uppercase placeholder:font-sans placeholder:tracking-normal placeholder:text-latte/40 placeholder:normal-case focus:border-honey focus:outline-none"
        />
        <button type="submit" className="rounded-full border border-honey/60 px-5 text-sm font-medium text-honey transition-colors hover:bg-honey hover:text-espresso">
          Apply
        </button>
      </div>
      {error && (
        <p role="alert" className="mt-2 flex items-start gap-1.5 px-1 text-xs text-[#f0a58a]">
          <AlertCircle className="mt-px h-3.5 w-3.5 shrink-0" /> {error}
        </p>
      )}
    </form>
  );
}

type Placed = { orderNo: number; total: number; table: number };

/** At a table: send the cart straight to the kitchen's order screen, no waiter or WhatsApp needed. */
function SendToKitchen({ table, onPlaced }: { table: number; onPlaced: (p: Placed) => void }) {
  const { items, total, coupon, clear, cafe } = useCart();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const send = async () => {
    setBusy(true);
    setError(null);
    const { data, error } = await getPublicSupabase().rpc("place_order", {
      p_cafe_id: cafe.id,
      p_table_no: table,
      p_items: items.map((i) => ({ id: i.id, qty: i.qty })),
      p_coupon_code: coupon?.ok ? coupon.offer.code : null,
      p_discount: coupon?.ok ? coupon.discount : 0,
      p_note: note.trim() || null,
    });
    setBusy(false);
    const row = Array.isArray(data) ? data[0] : null;
    if (error || !row) {
      setError(
        error?.message.includes("not available")
          ? "Sorry, something in your cart just sold out. Please check the menu again."
          : "Couldn't send your order. Please check your internet and try again.",
      );
      return;
    }
    clear();
    setNote("");
    onPlaced({ orderNo: Number(row.order_no), total: Number(row.total), table });
  };

  return (
    <>
      <textarea
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Anything for the kitchen? e.g. less spicy (optional)"
        aria-label="Note for the kitchen"
        rows={2}
        maxLength={200}
        className="mt-4 w-full resize-none rounded-2xl border border-latte/15 bg-transparent px-4 py-3 text-sm text-foam placeholder:text-latte/40 focus:border-honey focus:outline-none"
      />
      {error && (
        <p role="alert" className="mt-2 flex items-start gap-1.5 text-xs text-[#f0a58a]">
          <AlertCircle className="mt-px h-3.5 w-3.5 shrink-0" /> {error}
        </p>
      )}
      <button
        onClick={send}
        disabled={busy}
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-full bg-honey py-3.5 font-medium text-espresso transition-transform hover:scale-[1.02] disabled:opacity-70"
      >
        {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <ChefHat className="h-5 w-5" />}
        Send order to kitchen · {formatPrice(total)}
      </button>
      <p className="mt-2 text-center text-xs text-latte/50">Served at Table {table}. Pay at the counter when you leave.</p>
    </>
  );
}

/** Shown after a table order goes through. */
function OrderPlaced({ placed, onDone }: { placed: Placed; onDone: () => void }) {
  return (
    <div className="grid flex-1 place-items-center px-8 text-center">
      <div>
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", damping: 12 }}
          className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-veg/15"
        >
          <CheckCircle2 className="h-10 w-10 text-veg" />
        </motion.div>
        <p className="mt-6 text-xs tracking-[0.3em] text-honey/80 uppercase">Order #{placed.orderNo}</p>
        <h3 className="mt-2 font-display text-3xl text-foam">It&apos;s with the kitchen!</h3>
        <p className="mt-3 text-latte/70">
          We&apos;ll bring it to <strong className="text-foam">Table {placed.table}</strong>. Your total is{" "}
          {formatPrice(placed.total)}, pay at the counter (cash or UPI) when you&apos;re done.
        </p>
        <button onClick={onDone} className="mt-8 rounded-full border border-latte/25 px-6 py-3 text-sm text-cream hover:border-honey hover:text-honey">
          Order something else
        </button>
      </div>
    </div>
  );
}

export function CartDrawer() {
  const { items, count, subtotal, total, coupon, isOpen, setOpen, setQty, clear, cafe } = useCart();
  const discount = coupon?.ok ? coupon.discount : 0;
  const table = useTable();
  const [placedOrder, setPlaced] = useState<Placed | null>(null);
  // Once something new goes in the cart, show the cart again instead of the confirmation.
  const placed = items.length === 0 ? placedOrder : null;
  const close = () => {
    setOpen(false);
    setPlaced(null);
  };

  // Close with Escape and stop the page scrolling behind the drawer.
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [isOpen, setOpen]);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={close}
            className="fixed inset-0 z-[70] bg-black/60 backdrop-blur-sm"
          />
          <motion.aside
            key="drawer"
            role="dialog"
            aria-label="Your cart"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 30, stiffness: 280 }}
            className="fixed inset-y-0 right-0 z-[80] flex w-full max-w-md flex-col border-l border-latte/10 bg-roast"
          >
            <header className="flex items-center justify-between border-b border-latte/10 px-6 py-5">
              <div>
                <h2 className="font-display text-2xl text-foam">Your cart</h2>
                <p className="text-xs text-latte/60">
                  {table ? `Table ${table} · ` : ""}
                  {count === 0 ? "Nothing here yet" : `${count} item${count > 1 ? "s" : ""}`}
                </p>
              </div>
              <button onClick={close} aria-label="Close cart" className="rounded-full p-2 text-latte/70 hover:bg-latte/10 hover:text-foam">
                <X className="h-5 w-5" />
              </button>
            </header>

            {placed ? (
              <OrderPlaced placed={placed} onDone={close} />
            ) : (
            <div className="flex-1 overflow-y-auto px-6 py-4">
              {items.length === 0 ? (
                <div className="grid h-full place-items-center text-center">
                  <div>
                    <ShoppingBag className="mx-auto h-10 w-10 text-latte/30" />
                    <p className="mt-4 text-latte/70">Your cart is empty.</p>
                    <p className="text-sm text-latte/50">Add something delicious to get started.</p>
                  </div>
                </div>
              ) : (
                <ul className="space-y-4">
                  <AnimatePresence initial={false}>
                    {items.map((item) => (
                      <motion.li
                        key={item.id}
                        layout
                        initial={{ opacity: 0, x: 30 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 30, height: 0, marginTop: 0 }}
                        className="flex gap-4 rounded-2xl border border-latte/10 bg-cocoa/40 p-3"
                      >
                        <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-black">
                          {item.image && <Image src={item.image} alt={item.name} fill sizes="80px" className="object-cover" />}
                        </div>
                        <div className="flex min-w-0 flex-1 flex-col justify-between">
                          <div className="flex items-start gap-2">
                            <VegMark veg={item.isVeg} />
                            <p className="text-sm leading-tight font-medium text-foam">{item.name}</p>
                          </div>
                          <div className="flex items-center justify-between">
                            <div className="flex items-center rounded-full border border-latte/20">
                              <button onClick={() => setQty(item.id, item.qty - 1)} aria-label={`Remove one ${item.name}`} className="p-2 text-latte hover:text-honey">
                                {item.qty === 1 ? <Trash2 className="h-3.5 w-3.5" /> : <Minus className="h-3.5 w-3.5" />}
                              </button>
                              <span className="w-6 text-center text-sm text-foam tabular-nums">{item.qty}</span>
                              <button onClick={() => setQty(item.id, item.qty + 1)} aria-label={`Add one more ${item.name}`} className="p-2 text-latte hover:text-honey">
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            </div>
                            <span className="font-medium text-honey tabular-nums">{formatPrice(item.price * item.qty)}</span>
                          </div>
                        </div>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
              )}
            </div>
            )}

            {items.length > 0 && !placed && (
              <footer className="border-t border-latte/10 px-6 py-5">
                <CouponBox />
                {discount > 0 && (
                  <dl className="mt-4 space-y-1 text-sm">
                    <div className="flex justify-between text-latte/70">
                      <dt>Subtotal</dt>
                      <dd className="tabular-nums">{formatPrice(subtotal)}</dd>
                    </div>
                    <div className="flex justify-between text-veg">
                      <dt>Coupon discount</dt>
                      <dd className="tabular-nums">−{formatPrice(discount)}</dd>
                    </div>
                  </dl>
                )}
                <div className="mt-3 flex items-baseline justify-between">
                  <span className="text-latte/70">Total</span>
                  <motion.span key={total} initial={{ scale: 1.15 }} animate={{ scale: 1 }} className="font-display text-3xl text-foam tabular-nums">
                    {formatPrice(total)}
                  </motion.span>
                </div>
                {table ? (
                  <SendToKitchen table={table} onPlaced={setPlaced} />
                ) : (
                <>
                <a
                  href={whatsappOrderLink(
                    cafe.phone,
                    cafe.name,
                    items,
                    coupon?.ok ? { code: coupon.offer.code!, title: coupon.offer.title, discount } : undefined,
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-[#25D366] py-3.5 font-medium text-black transition-transform hover:scale-[1.02]"
                >
                  <WhatsAppIcon /> Order now · {formatPrice(total)}
                </a>
                <p className="mt-2 text-center text-xs text-latte/50">
                  Sends all {count} item{count > 1 ? "s" : ""} in your cart to the cafe on WhatsApp
                </p>
                </>
                )}
                <button onClick={clear} className="mt-3 w-full text-center text-xs text-latte/50 hover:text-latte">
                  Clear cart
                </button>
              </footer>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

/** "Added to cart" confirmation that pops up at the bottom of the screen. */
export function CartToast() {
  const { addedTick, lastAdded, setOpen } = useCart();
  return (
    <AnimatePresence>
      {addedTick > 0 && (
        <motion.button
          key={addedTick}
          onClick={() => setOpen(true)}
          initial={{ opacity: 0, y: 40, scale: 0.9 }}
          animate={{ opacity: [0, 1, 1, 0], y: [40, 0, 0, 20], scale: [0.9, 1, 1, 0.95] }}
          transition={{ duration: 2.6, times: [0, 0.12, 0.85, 1] }}
          className="fixed bottom-6 left-1/2 z-[60] flex -translate-x-1/2 items-center gap-2 rounded-full border border-honey/30 bg-roast/95 px-5 py-3 text-sm text-foam shadow-2xl backdrop-blur"
        >
          <CheckCircle2 className="h-4 w-4 text-veg" />
          <span>
            <strong className="font-medium">{lastAdded}</strong> added to cart
          </span>
          <span className="ml-1 text-honey">View</span>
        </motion.button>
      )}
    </AnimatePresence>
  );
}

export function WhatsAppIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.39-1.47-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35zM12.04 21.5h-.01a9.4 9.4 0 0 1-4.8-1.32l-.34-.2-3.57.94.95-3.48-.22-.36a9.43 9.43 0 1 1 7.99 4.42zm8.02-17.45A11.32 11.32 0 0 0 12.04.75C5.8.75.72 5.83.72 12.07c0 2 .52 3.94 1.51 5.65L.62 23.25l5.66-1.48a11.3 11.3 0 0 0 5.76 1.47h.01c6.24 0 11.32-5.08 11.32-11.32 0-3.02-1.18-5.87-3.31-8.01z" />
    </svg>
  );
}
