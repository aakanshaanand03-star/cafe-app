export type OrderLine = { name: string; price: number; qty: number };

export const formatPrice = (n: number) => `₹${n.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;

/** A coupon applied in the cart, spelled out in the order message so staff can check it. */
export type OrderCoupon = { code: string; title: string; discount: number };

export type Payment = "online" | "cash";

/**
 * Builds a wa.me link with a neatly formatted order message for the cafe: who is ordering, what,
 * and how they're paying. When the customer scanned a table's QR code, the table number leads the message.
 */
export function whatsappOrderLink(
  phone: string | null,
  cafeName: string,
  lines: OrderLine[],
  o: { name: string; payment: Payment; ref: string; coupon?: OrderCoupon; table?: number | null },
) {
  const number = (phone ?? "").replace(/\D/g, "");
  const subtotal = lines.reduce((sum, l) => sum + l.price * l.qty, 0);
  const total = subtotal - (o.coupon?.discount ?? 0);
  const message = [
    ...(o.table ? [`🪑 *TABLE ${o.table}*`] : []),
    `🧾 Order #${o.ref}`,
    `👤 ${o.name}`,
    "",
    o.table
      ? `Hi ${cafeName}! I'm at Table ${o.table} and I'd like to order:`
      : `Hi ${cafeName}! I'd like to place an order:`,
    "",
    ...lines.map((l) => `• ${l.qty} × ${l.name} (${formatPrice(l.price * l.qty)})`),
    "",
    ...(o.coupon
      ? [
          `Subtotal: ${formatPrice(subtotal)}`,
          `Coupon ${o.coupon.code} (${o.coupon.title}): −${formatPrice(o.coupon.discount)}`,
        ]
      : []),
    `*Total: ${formatPrice(total)}*`,
    o.payment === "online" ? `💳 Payment: paid online by UPI (please check)` : `💵 Payment: cash at the counter`,
    "",
    "Please confirm. Thank you!",
  ].join("\n");
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

/** A wa.me link with any message, e.g. to claim an offer or reserve a table. */
export function whatsappLink(phone: string | null, message: string) {
  return `https://wa.me/${(phone ?? "").replace(/\D/g, "")}?text=${encodeURIComponent(message)}`;
}
