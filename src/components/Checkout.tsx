"use client";

import { useState } from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { useCart } from "@/lib/cart";
import { useTable } from "@/lib/table";
import { formatPrice, whatsappOrderLink } from "@/lib/whatsapp";
import { getPublicSupabase } from "@/lib/supabase-browser";
import { WhatsAppIcon } from "@/components/icons";

const PHONE_KEY = "cafe-phone-v1";

/** "+91 98765-43210", "098765 43210" and "9876543210" all become "9876543210". */
function normalizePhone(raw: string) {
  let digits = raw.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  return digits;
}
const isPhone = (digits: string) => /^[6-9]\d{9}$/.test(digits);

/** A short code that ties the WhatsApp message to the order in the owner's dashboard, e.g. "K7Q2M". */
function newRef() {
  const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(5));
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
}

/**
 * The cart's order button. Asks for the customer's WhatsApp number (remembered on this phone),
 * opens WhatsApp with the order, and logs the order so the owner sees it in the dashboard.
 */
export function Checkout() {
  const { items, count, total, coupon, cafe } = useCart();
  const table = useTable();
  const discount = coupon?.ok ? coupon.discount : 0;
  // This only renders once the cart is open in the browser, so reading localStorage here is safe.
  const [phone, setPhone] = useState(() => localStorage.getItem(PHONE_KEY) ?? "");
  const [error, setError] = useState(false);
  const [sent, setSent] = useState<{ ref: string; signature: string; link: string } | null>(null);

  const digits = normalizePhone(phone);
  // A new order starts whenever the cart, coupon or table changes after sending.
  const signature = JSON.stringify([items.map((i) => [i.id, i.qty]), coupon?.ok ? coupon.offer.code : null, table]);
  const done = sent?.signature === signature ? sent : null;

  const order = () => {
    if (!isPhone(digits)) {
      setError(true);
      return;
    }
    localStorage.setItem(PHONE_KEY, digits);
    const ref = newRef();
    const couponInfo = coupon?.ok ? { code: coupon.offer.code!, title: coupon.offer.title, discount } : undefined;
    const link = whatsappOrderLink(cafe.phone, cafe.name, items, couponInfo, table, ref);
    // Open WhatsApp straight away (inside the tap, so phones don't block it), then log the order.
    const tab = window.open(link, "_blank");
    if (tab) tab.opener = null;
    else window.location.assign(link);
    setSent({ ref, signature, link });
    getPublicSupabase()
      .rpc("log_order", {
        p_cafe_id: cafe.id,
        p_table_no: table,
        p_items: items.map((i) => ({ id: i.id, qty: i.qty })),
        p_phone: digits,
        p_ref: ref,
        p_coupon_code: couponInfo?.code ?? null,
        p_discount: discount,
      })
      .then(({ error }) => error && console.warn("Order not logged:", error.message));
  };

  if (done) {
    return (
      <div className="mt-4 rounded-2xl border border-veg/40 bg-veg/10 p-4 text-sm">
        <p className="flex items-center gap-2 font-medium text-foam">
          <CheckCircle2 className="h-4 w-4 text-veg" /> Order #{done.ref} is ready in WhatsApp
        </p>
        <p className="mt-1 text-latte/70">
          Tap <strong className="text-foam">Send</strong> in WhatsApp to place it. The cafe will confirm it there.
        </p>
        <a
          href={done.link}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-full border border-[#25D366]/60 py-2.5 text-[#25D366]"
        >
          <WhatsAppIcon className="h-4 w-4" /> Open WhatsApp again
        </a>
      </div>
    );
  }

  return (
    <div className="mt-4">
      <label className="block">
        <span className="mb-1.5 block text-xs text-latte/70">Your WhatsApp number</span>
        <div
          className={`flex items-center rounded-full border bg-black/20 focus-within:border-honey ${error && !isPhone(digits) ? "border-[#f0a58a]" : "border-latte/20"}`}
        >
          <span className="pl-4 text-sm text-latte/60">+91</span>
          <input
            type="tel"
            inputMode="numeric"
            autoComplete="tel-national"
            value={phone}
            onChange={(e) => {
              // The +91 is already shown in front, so drop a pasted one.
              setPhone(e.target.value.replace(/^\s*\+91[\s-]*/, ""));
              setError(false);
            }}
            placeholder="98765 43210"
            aria-label="Your WhatsApp number"
            className="min-w-0 flex-1 bg-transparent px-2 py-2.5 text-sm tracking-wide text-foam placeholder:text-latte/30 focus:outline-none"
          />
        </div>
      </label>
      {error && !isPhone(digits) ? (
        <p role="alert" className="mt-1.5 flex items-start gap-1.5 px-1 text-xs text-[#f0a58a]">
          <AlertCircle className="mt-px h-3.5 w-3.5 shrink-0" /> Enter your 10-digit WhatsApp number so the cafe can
          confirm your order.
        </p>
      ) : (
        <p className="mt-1.5 px-1 text-[11px] text-latte/40">
          Only the cafe sees it, to confirm your order and send the bill.
        </p>
      )}
      <button
        onClick={order}
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-full bg-[#25D366] py-3.5 font-medium text-black transition-transform hover:scale-[1.02]"
      >
        <WhatsAppIcon /> Order now · {formatPrice(total)}
      </button>
      <p className="mt-2 text-center text-xs text-latte/50">
        {table
          ? `Sends your order for Table ${table} to the cafe on WhatsApp. Pay at the counter.`
          : `Sends all ${count} item${count > 1 ? "s" : ""} in your cart to the cafe on WhatsApp`}
      </p>
    </div>
  );
}
