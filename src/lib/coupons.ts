import type { Offer } from "@/lib/types";
import { formatTime } from "@/lib/hours";
import { formatPrice } from "@/lib/whatsapp";

type Line = { id: string; price: number; qty: number };

export type CouponResult = { ok: true; offer: Offer; discount: number; note: string } | { ok: false; reason: string };

const DAY_NAMES = ["Sundays", "Mondays", "Tuesdays", "Wednesdays", "Thursdays", "Fridays", "Saturdays"];

/** The current day, time and date in Bhopal, whatever the visitor's own time zone. */
function nowInIst(now: Date) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      weekday: "short",
      hourCycle: "h23",
    })
      .formatToParts(now)
      .map((p) => [p.type, p.value]),
  );
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    day: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(parts.weekday),
    minutes: Number(parts.hour) * 60 + Number(parts.minute),
  };
}

const toMinutes = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
};

function describeDays(days: number[]) {
  const set = [...days].sort().join(",");
  if (set === "1,2,3,4,5") return "weekdays";
  if (set === "0,6") return "weekends";
  return days.map((d) => DAY_NAMES[d]).join(" and ");
}

/**
 * Checks a coupon code against today's offers and works out the discount for the cart.
 * Runs in the browser; the order still goes to the cafe on WhatsApp, where staff confirm it.
 */
export function evaluateCoupon(rawCode: string, offers: Offer[], lines: Line[], now = new Date()): CouponResult {
  const code = rawCode.trim().toUpperCase();
  if (!code) return { ok: false, reason: "Type or paste a coupon code first." };

  const offer = offers.find((o) => o.code?.toUpperCase() === code);
  if (!offer || !offer.discount_kind) {
    return { ok: false, reason: `"${code}" isn't a valid code. Copy one from Today's offers.` };
  }

  const ist = nowInIst(now);
  if (offer.valid_until && ist.date > offer.valid_until) {
    return { ok: false, reason: "This offer has ended." };
  }
  if (offer.days_of_week?.length && !offer.days_of_week.includes(ist.day)) {
    return { ok: false, reason: `This code works on ${describeDays(offer.days_of_week)} only.` };
  }
  if (offer.starts_at && offer.ends_at) {
    const start = toMinutes(offer.starts_at);
    const end = toMinutes(offer.ends_at);
    if (ist.minutes < start || ist.minutes >= end) {
      return {
        ok: false,
        reason: `This code works from ${formatTime(offer.starts_at)} to ${formatTime(offer.ends_at)} only.`,
      };
    }
  }

  const subtotal = lines.reduce((sum, l) => sum + l.price * l.qty, 0);
  const label = offer.item_label ?? "the dishes in this offer";
  let discount = 0;
  let note = "";

  switch (offer.discount_kind) {
    case "percent": {
      const pct = offer.discount_value ?? 0;
      discount = Math.round((subtotal * pct) / 100);
      note = `${pct}% off your bill`;
      break;
    }
    case "bogo": {
      // Pair the units up from the most expensive down; the cheaper one of each pair is free.
      const units = lines
        .filter((l) => offer.item_ids.includes(l.id))
        .flatMap((l) => Array.from({ length: l.qty }, () => l.price))
        .sort((a, b) => b - a);
      if (units.length < 2) return { ok: false, reason: `Add 2 ${label} to get one free.` };
      discount = units.filter((_, i) => i % 2 === 1).reduce((a, b) => a + b, 0);
      const free = Math.floor(units.length / 2);
      note = `${free} ${free === 1 ? "drink" : "drinks"} free`;
      break;
    }
    case "combo": {
      const parts = offer.item_ids.map((id) => lines.find((l) => l.id === id));
      if (parts.length === 0 || parts.some((p) => !p)) {
        return { ok: false, reason: `Add ${label} to your cart to get this combo.` };
      }
      const sets = Math.min(...parts.map((p) => p!.qty));
      const regular = parts.reduce((sum, p) => sum + p!.price, 0);
      discount = Math.max(0, (regular - (offer.discount_value ?? regular)) * sets);
      note = `${sets} combo${sets > 1 ? "s" : ""} at ${formatPrice(offer.discount_value ?? regular)}`;
      break;
    }
  }

  if (discount <= 0) return { ok: false, reason: `${offer.title} doesn't lower this cart's total.` };
  return { ok: true, offer, discount: Math.min(discount, subtotal), note };
}
