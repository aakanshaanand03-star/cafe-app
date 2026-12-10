export type OrderLine = { name: string; price: number; qty: number };

export const formatPrice = (n: number) => `₹${n.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;

/** Builds a wa.me link with a neatly formatted order message for the cafe. */
export function whatsappOrderLink(phone: string | null, cafeName: string, lines: OrderLine[]) {
  const number = (phone ?? "").replace(/\D/g, "");
  const total = lines.reduce((sum, l) => sum + l.price * l.qty, 0);
  const message = [
    `Hi ${cafeName}! I'd like to place an order:`,
    "",
    ...lines.map((l) => `• ${l.qty} × ${l.name} (${formatPrice(l.price * l.qty)})`),
    "",
    `Total: ${formatPrice(total)}`,
    "",
    "Please confirm. Thank you!",
  ].join("\n");
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

/** A wa.me link with any message, e.g. to claim an offer or reserve a table. */
export function whatsappLink(phone: string | null, message: string) {
  return `https://wa.me/${(phone ?? "").replace(/\D/g, "")}?text=${encodeURIComponent(message)}`;
}
