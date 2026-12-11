export type OrderLine = { name: string; price: number; qty: number };

export const formatPrice = (n: number) => `₹${n.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;

/** A coupon applied in the cart, spelled out in the order message so staff can check it. */
export type OrderCoupon = { code: string; title: string; discount: number };

/**
 * Builds a wa.me link with a neatly formatted order message for the cafe.
 * When the customer scanned a table's QR code, the table number leads the message so staff know where to serve.
 */
export function whatsappOrderLink(
  phone: string | null,
  cafeName: string,
  lines: OrderLine[],
  coupon?: OrderCoupon,
  table?: number | null,
  ref?: string,
) {
  const number = (phone ?? "").replace(/\D/g, "");
  const subtotal = lines.reduce((sum, l) => sum + l.price * l.qty, 0);
  const total = subtotal - (coupon?.discount ?? 0);
  const message = [
    ...(table ? [`🪑 *TABLE ${table}*`, ""] : []),
    ...(ref ? [`🧾 Order #${ref}`, ""] : []),
    table
      ? `Hi ${cafeName}! I'm at Table ${table} and I'd like to order:`
      : `Hi ${cafeName}! I'd like to place an order:`,
    "",
    ...lines.map((l) => `• ${l.qty} × ${l.name} (${formatPrice(l.price * l.qty)})`),
    "",
    ...(coupon
      ? [
          `Subtotal: ${formatPrice(subtotal)}`,
          `Coupon ${coupon.code} (${coupon.title}): −${formatPrice(coupon.discount)}`,
        ]
      : []),
    `Total: ${formatPrice(total)}`,
    "",
    table ? `Please serve it at Table ${table}. I'll pay at the counter. Thank you!` : "Please confirm. Thank you!",
  ].join("\n");
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

/** A wa.me link with any message, e.g. to claim an offer or reserve a table. */
export function whatsappLink(phone: string | null, message: string) {
  return `https://wa.me/${(phone ?? "").replace(/\D/g, "")}?text=${encodeURIComponent(message)}`;
}
