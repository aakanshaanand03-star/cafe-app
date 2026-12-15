"use client";

import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  Banknote,
  BellRing,
  Check,
  CheckCircle2,
  Clock,
  Image as ImageIcon,
  Loader2,
  Phone,
  Smartphone,
  X,
  Zap,
} from "lucide-react";
import { getBrowserSupabase } from "@/lib/supabase-browser";
import { formatPrice } from "@/lib/whatsapp";
import { WhatsAppIcon } from "@/components/icons";
import { drawThanksPoster } from "@/components/admin/cards";
import { sendWhatsApp } from "@/app/admin/actions";
import { SITE_URL } from "@/lib/site";

type Status = "new" | "confirmed" | "served" | "paid" | "cancelled";
type Order = {
  id: string;
  order_no: number;
  ref: string;
  table_no: number | null;
  customer_phone: string;
  customer_name: string | null;
  payment_method: "online" | "cash" | null;
  is_paid: boolean;
  paid_at: string | null;
  prep_minutes: number | null;
  confirmed_at: string | null;
  items: { id: string; name: string; price: number; qty: number }[];
  subtotal: number;
  coupon_code: string | null;
  discount: number;
  total: number;
  status: Status;
  created_at: string;
  review_token: string;
};
type CafeInfo = { name: string; instagram: string | null; place: string };

const STATUS: Record<Status, { label: string; className: string }> = {
  new: { label: "New", className: "bg-honey text-espresso" },
  confirmed: { label: "Preparing", className: "bg-sky-400/20 text-sky-300" },
  served: { label: "Ready · at counter", className: "bg-violet-400/20 text-violet-300" },
  paid: { label: "Completed", className: "bg-veg/20 text-veg" },
  cancelled: { label: "Cancelled", className: "bg-latte/10 text-latte/50" },
};
const ACTIVE: Status[] = ["new", "confirmed", "served"];
/** Preparation times the owner can pick when confirming an order, in minutes. */
const PREP_TIMES = [5, 10, 15, 20, 30, 45];

const toOrder = (o: Record<string, unknown>) =>
  ({
    ...o,
    subtotal: Number(o.subtotal),
    discount: Number(o.discount),
    total: Number(o.total),
    order_no: Number(o.order_no),
  }) as Order;

const prettyPhone = (p: string) => `+91 ${p.slice(0, 5)} ${p.slice(5)}`;
const where = (o: Order) => (o.table_no ? `Table ${o.table_no}` : "No table");

const timeAgo = (iso: string, now: number) => {
  const mins = Math.max(0, Math.round((now - new Date(iso).getTime()) / 60000));
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  return new Date(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });
};

/** Opens the customer's own WhatsApp chat with the message typed in, ready to send. */
function openChat(phone: string, text: string) {
  const tab = window.open(`https://wa.me/91${phone}?text=${encodeURIComponent(text)}`, "_blank");
  if (tab) tab.opener = null;
}

const clock = (d: Date) =>
  d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });
const readyAt = (o: Order) =>
  o.confirmed_at && o.prep_minutes ? new Date(new Date(o.confirmed_at).getTime() + o.prep_minutes * 60_000) : null;
const hello = (o: Order) => (o.customer_name ? `Hi ${o.customer_name.split(" ")[0]}! ` : "Hi! ");

/** The bill as WhatsApp text: dishes, coupon, total and how it's being paid. */
function billText(o: Order, paid: boolean) {
  return [
    `🧾 *Bill · Order #${o.ref}*${o.table_no ? ` · Table ${o.table_no}` : ""}`,
    ...o.items.map((it) => `• ${it.qty} × ${it.name} — ${formatPrice(Number(it.price) * it.qty)}`),
    ...(o.coupon_code ? [`Coupon ${o.coupon_code}: −${formatPrice(o.discount)}`] : []),
    `*Total: ${formatPrice(o.total)}*`,
    paid
      ? "💳 Paid online by UPI ✅"
      : o.payment_method === "online"
        ? "⏳ We're checking your UPI payment."
        : `💵 Please pay ${formatPrice(o.total)} in cash at the counter.`,
  ].join("\n");
}

/** The order's private "rate us" page: 1 to 5 stars, only once, only after the order is complete. */
const reviewLink = (o: Order) => `${SITE_URL ?? window.location.origin}/review/${o.review_token}`;

/** What each step sends to the customer on WhatsApp. */
function messages(o: Order, cafe: CafeInfo, opts: { minutes: number; paid: boolean }) {
  const by = clock(new Date(Date.now() + opts.minutes * 60_000));
  return {
    confirm: [
      `✅ *Order #${o.ref} confirmed!*`,
      "",
      `${hello(o)}Thanks for your order at ${cafe.name} 🙏`,
      `👨‍🍳 Your food is being prepared and will be ready in about *${opts.minutes} minutes* (by ${by}).`,
      "",
      billText(o, opts.paid),
    ].join("\n"),
    ready: [
      `🍽️ *Your food is ready!* (Order #${o.ref})`,
      "",
      `${hello(o)}Kindly collect it from the counter.`,
      ...(o.is_paid
        ? []
        : [
            o.payment_method === "online"
              ? `If your UPI payment didn't go through, please pay ${formatPrice(o.total)} in cash at the counter.`
              : `Please pay ${formatPrice(o.total)} in cash at the counter.`,
          ]),
      "",
      "Enjoy your meal! ☕",
    ].join("\n"),
    thanks: [
      `💛 *Thank you for visiting ${cafe.name}!*`,
      "",
      `${hello(o)}We hope you enjoyed your food.`,
      "",
      "⭐ *How was it?* Rate us in 5 seconds:",
      reviewLink(o),
      "",
      "Visit again soon! ☕",
      ...(cafe.instagram ? ["", `📸 instagram.com/${cafe.instagram}`] : []),
    ].join("\n"),
  };
}

/** A short two-note chime for new orders (no sound file needed). */
function chime() {
  try {
    const ctx = new AudioContext();
    [880, 1320].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = ctx.currentTime + i * 0.18;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.3, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.55);
    });
  } catch {
    // Sound is a bonus; the order still shows up.
  }
}

/**
 * Every order customers sent in the last 24 hours, newest first: who, table, WhatsApp number, dishes,
 * total and how they're paying. New orders appear live with a chime. The steps:
 * 1. Confirm: pick a preparation time; the customer gets "thanks, your food is being prepared" with the bill.
 * 2. Food ready: the customer gets "kindly collect it from the counter" (and "pay in cash" if not paid).
 * 3. Collected (and cash received): the order is completed; a thank-you message and poster can follow.
 * With automatic WhatsApp set up, each message goes straight from the cafe's WhatsApp Business number;
 * otherwise (or if WhatsApp refuses) the owner's own WhatsApp opens with the message typed in.
 */
export function OrdersBoard({
  cafeId,
  onNewCount,
  autoWhatsApp,
}: {
  cafeId: string;
  onNewCount: (n: number) => void;
  autoWhatsApp: boolean;
}) {
  const supabase = getBrowserSupabase();
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [cafe, setCafe] = useState<CafeInfo | null>(null);
  const [view, setView] = useState<"active" | "all">("active");
  const [tableFilter, setTableFilter] = useState<number | "none" | "all">("all");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [fresh, setFresh] = useState<ReadonlySet<string>>(() => new Set());
  // Orders paid just now stay on the to-do list until "Done", so the poster can still be sent.
  const [justPaid, setJustPaid] = useState<ReadonlySet<string>>(() => new Set());
  // Per new order: the preparation time picked, and (for UPI orders) whether the money has arrived.
  const [prep, setPrep] = useState<Record<string, number>>({});
  const [upiSeen, setUpiSeen] = useState<Record<string, boolean>>({});
  // Automatic WhatsApp: the last message sent (for the toast), and messages WhatsApp refused, per order.
  const [sent, setSent] = useState<{ key: number; text: string } | null>(null);
  const [failed, setFailed] = useState<Record<string, { reason: string; text: string; changes?: Partial<Order> }>>({});

  useEffect(() => {
    if (!sent) return;
    const timer = setTimeout(() => setSent(null), 4000);
    return () => clearTimeout(timer);
  }, [sent]);

  const load = useCallback(async () => {
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const { data } = await supabase
      .from("orders")
      .select("*")
      .eq("cafe_id", cafeId)
      .gte("created_at", since)
      .order("created_at", { ascending: false });
    if (data) setOrders(data.map(toOrder));
  }, [supabase, cafeId]);

  useEffect(() => {
    const run = async () => load();
    run();
    supabase
      .from("cafes")
      .select("name, instagram, address, city")
      .eq("id", cafeId)
      .single()
      .then(({ data }) => {
        if (!data) return;
        const area = (data.address ?? "")
          .split(",")
          .map((p: string) => p.trim())
          .find((p: string) => /nagar|colony|road|market|chowk|square|sector|area/i.test(p));
        setCafe({ name: data.name, instagram: data.instagram, place: [area, data.city].filter(Boolean).join(", ") });
      });
    const channel = supabase
      .channel(`orders-${cafeId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "orders", filter: `cafe_id=eq.${cafeId}` },
        (payload) => {
          if (payload.eventType === "INSERT") {
            const order = toOrder(payload.new);
            setFresh((set) => new Set(set).add(order.id));
            chime();
            setOrders((list) => [order, ...(list ?? []).filter((o) => o.id !== order.id)]);
          } else if (payload.eventType === "UPDATE") {
            const order = toOrder(payload.new);
            setOrders((list) => (list ?? []).map((o) => (o.id === order.id ? order : o)));
          }
        },
      )
      .subscribe();
    // A safety net in case the live connection drops (e.g. the phone slept), plus fresh "x min ago" labels.
    const timer = setInterval(() => {
      setNow(Date.now());
      run();
    }, 30_000);
    return () => {
      clearInterval(timer);
      supabase.removeChannel(channel);
    };
  }, [supabase, cafeId, load]);

  const newCount = orders?.filter((o) => o.status === "new").length ?? 0;
  useEffect(() => onNewCount(newCount), [newCount, onNewCount]);

  const save = async (order: Order, changes: Partial<Order>) => {
    setBusyId(order.id);
    setFresh((set) => {
      const next = new Set(set);
      next.delete(order.id);
      return next;
    });
    const { data, error } = await supabase.from("orders").update(changes).eq("id", order.id).select().single();
    if (!error && data) setOrders((list) => (list ?? []).map((o) => (o.id === order.id ? toOrder(data) : o)));
    setBusyId(null);
  };
  const paidNow = () => ({ is_paid: true, paid_at: new Date().toISOString() });
  const clearFailed = (id: string) =>
    setFailed((f) => {
      const next = { ...f };
      delete next[id];
      return next;
    });

  /**
   * Sends a message to the customer, then saves the order's new step. With automatic WhatsApp the message
   * goes out from the business number and the step is saved only once WhatsApp accepts it.
   */
  const deliver = async (order: Order, text: string, changes?: Partial<Order>) => {
    if (!autoWhatsApp) {
      openChat(order.customer_phone, text);
      if (changes) save(order, changes);
      return;
    }
    setBusyId(order.id);
    clearFailed(order.id);
    let result: Awaited<ReturnType<typeof sendWhatsApp>>;
    try {
      const { data } = await supabase.auth.getSession();
      result = data.session
        ? await sendWhatsApp(data.session.access_token, order.id, text)
        : { ok: false, reason: "Please sign in again." };
    } catch {
      result = { ok: false, reason: "Couldn't reach the server. Check the internet and try again." };
    }
    if (result.ok) {
      const note = `Sent to ${order.customer_name ?? prettyPhone(order.customer_phone)} on WhatsApp`;
      setSent((prev) => ({ key: (prev?.key ?? 0) + 1, text: note }));
      if (changes) await save(order, changes);
      else setBusyId(null);
    } else {
      setFailed((f) => ({ ...f, [order.id]: { reason: result.reason, text, changes } }));
      setBusyId(null);
    }
  };

  /** When WhatsApp refused: send the same message from the owner's own WhatsApp instead. */
  const sendMyself = (order: Order) => {
    const f = failed[order.id];
    if (!f) return;
    clearFailed(order.id);
    openChat(order.customer_phone, f.text);
    if (f.changes) save(order, f.changes);
  };

  /** Step 1: tell the customer it's being prepared (with the time and the bill). */
  const confirm = (order: Order) => {
    if (!cafe) return;
    const minutes = prep[order.id] ?? 15;
    const paid = order.payment_method === "online" && !!upiSeen[order.id];
    deliver(order, messages(order, cafe, { minutes, paid }).confirm, {
      status: "confirmed",
      prep_minutes: minutes,
      confirmed_at: new Date().toISOString(),
      ...(paid ? paidNow() : {}),
    });
  };

  /** Step 2: tell the customer to collect the food from the counter. */
  const ready = (order: Order) => {
    if (!cafe) return;
    deliver(order, messages(order, cafe, { minutes: 0, paid: order.is_paid }).ready, { status: "served" });
  };

  /** Step 3: picked up (and paid). Stays on the list until "Done" so thanks can still be sent. */
  const complete = (order: Order) => {
    setJustPaid((set) => new Set(set).add(order.id));
    save(order, { status: "paid", ...(order.is_paid ? {} : paidNow()) });
  };

  const sayThanks = (order: Order) => cafe && deliver(order, messages(order, cafe, { minutes: 0, paid: true }).thanks);

  const sharePoster = async () => {
    if (!cafe) return;
    const blob = await drawThanksPoster({
      cafeName: cafe.name,
      photo: "/story/lake-dusk.webp",
      instagram: cafe.instagram,
      place: cafe.place,
    });
    const file = new File([blob], "thank-you.png", { type: "image/png" });
    if (navigator.canShare?.({ files: [file] })) {
      navigator.share({ files: [file] }).catch(() => {});
    } else {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "thank-you.png";
      a.click();
    }
  };

  if (!orders) {
    return (
      <div className="grid h-40 place-items-center text-latte/60">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }

  const isToDo = (o: Order) => ACTIVE.includes(o.status) || (o.status === "paid" && justPaid.has(o.id));
  const inView = view === "active" ? orders.filter(isToDo) : orders;
  const tables = [...new Set(inView.map((o) => o.table_no ?? 0))].sort((a, b) => a - b);
  const shown = inView.filter((o) =>
    tableFilter === "all" ? true : tableFilter === "none" ? o.table_no === null : o.table_no === tableFilter,
  );
  const sales = orders.filter((o) => o.is_paid && o.status !== "cancelled").reduce((sum, o) => sum + o.total, 0);
  const chip = (active: boolean) =>
    `shrink-0 rounded-full border px-3.5 py-1.5 text-xs ${active ? "border-honey bg-honey/10 text-honey" : "border-latte/15 text-latte/70"}`;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          {(["active", "all"] as const).map((v) => (
            <button
              key={v}
              onClick={() => {
                setView(v);
                setTableFilter("all");
              }}
              aria-pressed={view === v}
              className={`rounded-full border px-4 py-2 text-sm ${view === v ? "border-honey bg-honey/10 text-honey" : "border-latte/15 text-latte/70"}`}
            >
              {v === "active" ? `To do (${orders.filter(isToDo).length})` : `Last 24 h (${orders.length})`}
            </button>
          ))}
        </div>
        <p className="text-sm text-latte/60">
          Paid, last 24 h: <span className="text-foam tabular-nums">{formatPrice(sales)}</span>
        </p>
      </div>

      {tables.length > 0 && (
        <div
          className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0"
          aria-label="Filter by table"
        >
          <button
            onClick={() => setTableFilter("all")}
            aria-pressed={tableFilter === "all"}
            className={chip(tableFilter === "all")}
          >
            All tables
          </button>
          {tables.map((t) => {
            const value = t === 0 ? "none" : t;
            const n = inView.filter((o) => (o.table_no ?? 0) === t).length;
            return (
              <button
                key={t}
                onClick={() => setTableFilter(value)}
                aria-pressed={tableFilter === value}
                className={chip(tableFilter === value)}
              >
                {t === 0 ? "No table" : `Table ${t}`} · {n}
              </button>
            );
          })}
        </div>
      )}

      <p className="mt-3 flex items-center gap-1.5 text-xs text-latte/45">
        <BellRing className="h-3.5 w-3.5" /> New orders appear here with a chime. Keep this page open.
      </p>
      {autoWhatsApp && (
        <p className="mt-2 flex items-start gap-1.5 text-xs text-[#5ee08f]">
          <Zap className="mt-px h-3.5 w-3.5 shrink-0" />
          Automatic WhatsApp is on: each button sends the message straight to the customer from your WhatsApp Business
          number.
        </p>
      )}

      {shown.length === 0 ? (
        <p className="mt-10 text-center text-latte/50">
          {view === "active" ? "No orders waiting. Nice and calm ☕" : "No orders in the last 24 hours yet."}
        </p>
      ) : (
        <ul className="mt-5 grid gap-3 sm:grid-cols-2">
          <AnimatePresence initial={false}>
            {shown.map((o) => {
              const busy = busyId === o.id;
              return (
                <motion.li
                  key={o.id}
                  layout
                  initial={{ opacity: 0, y: -20, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.97 }}
                  className={`rounded-2xl border p-4 ${
                    o.status === "new"
                      ? `border-honey/60 bg-honey/[0.07] ${fresh.has(o.id) ? "shadow-[0_0_30px_rgba(230,173,92,0.35)]" : ""}`
                      : "border-latte/10 bg-roast/60"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-display text-3xl leading-none text-foam">{where(o)}</p>
                      {o.customer_name && <p className="mt-1.5 text-sm text-foam">{o.customer_name}</p>}
                      <p className="mt-1 text-xs text-latte/50">
                        Order #{o.ref} · {timeAgo(o.created_at, now)}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${STATUS[o.status].className}`}
                    >
                      {STATUS[o.status].label}
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <a
                      href={`https://wa.me/91${o.customer_phone}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-full bg-[#25D366]/10 px-3 py-1.5 text-sm text-[#5ee08f] tabular-nums"
                      aria-label={`Open WhatsApp chat with ${prettyPhone(o.customer_phone)}`}
                    >
                      <Phone className="h-3.5 w-3.5" /> {prettyPhone(o.customer_phone)}
                    </a>
                    <PaymentBadge order={o} />
                  </div>

                  <ul className="mt-3 space-y-1 text-sm">
                    {o.items.map((it) => (
                      <li key={it.id} className="flex justify-between gap-3 text-latte/90">
                        <span>
                          <span className="font-semibold text-foam tabular-nums">{it.qty}×</span> {it.name}
                        </span>
                        <span className="text-latte/50 tabular-nums">{formatPrice(Number(it.price) * it.qty)}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-3 flex items-baseline justify-between border-t border-latte/10 pt-3 text-sm">
                    <span className="text-latte/60">
                      {o.coupon_code ? `${o.coupon_code} −${formatPrice(o.discount)}` : "Total"}
                    </span>
                    <span className="font-display text-xl text-foam tabular-nums">{formatPrice(o.total)}</span>
                  </div>

                  {o.status === "confirmed" && <ReadyBy order={o} now={now} />}

                  {o.status === "new" && (
                    <div className="mt-4 space-y-3 rounded-xl bg-black/25 p-3">
                      <div>
                        <p className="mb-1.5 flex items-center gap-1.5 text-xs text-latte/70">
                          <Clock className="h-3.5 w-3.5" /> Ready in
                        </p>
                        <div
                          className="flex flex-wrap gap-1.5"
                          role="group"
                          aria-label={`Preparation time for ${o.ref}`}
                        >
                          {PREP_TIMES.map((m) => (
                            <button
                              key={m}
                              onClick={() => setPrep((p) => ({ ...p, [o.id]: m }))}
                              aria-pressed={(prep[o.id] ?? 15) === m}
                              className={chip((prep[o.id] ?? 15) === m)}
                            >
                              {m} min
                            </button>
                          ))}
                        </div>
                      </div>
                      {o.payment_method === "online" && (
                        <label className="flex items-start gap-2.5 text-xs text-latte/80">
                          <input
                            type="checkbox"
                            checked={!!upiSeen[o.id]}
                            onChange={(e) => setUpiSeen((u) => ({ ...u, [o.id]: e.target.checked }))}
                            className="mt-0.5 h-4 w-4 accent-[#e6b15e]"
                          />
                          <span>
                            I&apos;ve received {formatPrice(o.total)} in my UPI app
                            <span className="block text-latte/45">Leave unticked if it hasn&apos;t arrived yet.</span>
                          </span>
                        </label>
                      )}
                    </div>
                  )}

                  {ACTIVE.includes(o.status) && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {o.status === "served" ? (
                        <button
                          disabled={busy}
                          onClick={() => complete(o)}
                          className="flex flex-1 items-center justify-center gap-2 rounded-full bg-veg px-3 py-2.5 text-sm font-medium text-white disabled:opacity-60"
                        >
                          <Check className="h-4 w-4" />
                          {o.is_paid ? "Collected · complete" : `Cash ${formatPrice(o.total)} received · complete`}
                        </button>
                      ) : (
                        <button
                          disabled={busy || !cafe}
                          onClick={() => (o.status === "new" ? confirm(o) : ready(o))}
                          className="flex flex-1 items-center justify-center gap-2 rounded-full bg-[#25D366] px-3 py-2.5 text-sm font-medium text-black disabled:opacity-60"
                        >
                          {busy && autoWhatsApp ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <WhatsAppIcon className="h-4 w-4" />
                          )}
                          {o.status === "new" ? "Confirm · send time & bill" : "Food ready · tell customer"}
                        </button>
                      )}
                      {o.status === "confirmed" && !o.is_paid && (
                        <button
                          disabled={busy}
                          onClick={() => save(o, paidNow())}
                          className="rounded-full border border-latte/20 px-3 py-2.5 text-xs text-latte/80 hover:border-veg hover:text-veg"
                        >
                          Mark paid
                        </button>
                      )}
                      {o.status !== "served" && (
                        <button
                          onClick={() =>
                            window.confirm(`Cancel order #${o.ref} (${where(o)})?`) && save(o, { status: "cancelled" })
                          }
                          disabled={busy}
                          aria-label={`Cancel order ${o.ref}`}
                          className="rounded-full border border-latte/15 px-3 text-latte/60 hover:text-[#f0a58a]"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  )}
                  {o.status === "paid" && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        onClick={() => sayThanks(o)}
                        disabled={!cafe || busy}
                        className="flex items-center gap-2 rounded-full border border-[#25D366]/50 px-4 py-2 text-xs text-[#5ee08f]"
                      >
                        <WhatsAppIcon className="h-3.5 w-3.5" /> Thank &amp; ask for rating
                      </button>
                      <button
                        onClick={sharePoster}
                        className="flex items-center gap-2 rounded-full border border-latte/20 px-4 py-2 text-xs text-latte hover:border-honey hover:text-honey"
                      >
                        <ImageIcon className="h-3.5 w-3.5" /> Thank-you poster
                      </button>
                      {justPaid.has(o.id) && (
                        <button
                          onClick={() =>
                            setJustPaid((set) => {
                              const next = new Set(set);
                              next.delete(o.id);
                              return next;
                            })
                          }
                          className="flex items-center gap-1.5 rounded-full bg-veg/20 px-4 py-2 text-xs text-veg"
                        >
                          <Check className="h-3.5 w-3.5" /> Done
                        </button>
                      )}
                    </div>
                  )}
                  {failed[o.id] && (
                    <div
                      role="alert"
                      className="mt-3 rounded-xl border border-[#f0a58a]/40 bg-[#f0a58a]/10 p-3 text-xs"
                    >
                      <p className="flex items-start gap-1.5 text-[#f0c2b0]">
                        <AlertTriangle className="mt-px h-3.5 w-3.5 shrink-0" />
                        <span>
                          <span className="font-medium text-[#f0a58a]">Not sent.</span> {failed[o.id].reason}
                        </span>
                      </p>
                      <div className="mt-2.5 flex flex-wrap gap-2">
                        <button
                          onClick={() => sendMyself(o)}
                          className="flex items-center gap-1.5 rounded-full bg-[#25D366] px-3.5 py-2 font-medium text-black"
                        >
                          <WhatsAppIcon className="h-3.5 w-3.5" /> Send from my WhatsApp instead
                        </button>
                        <button
                          onClick={() => clearFailed(o.id)}
                          className="rounded-full border border-latte/20 px-3.5 py-2 text-latte/70"
                        >
                          Dismiss
                        </button>
                      </div>
                    </div>
                  )}
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      )}

      <AnimatePresence>
        {sent && (
          <motion.p
            key={sent.key}
            role="status"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            className="fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-50 mx-auto flex max-w-sm items-center gap-2 rounded-full bg-[#25D366] px-4 py-3 text-sm font-medium text-black shadow-xl"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" /> {sent.text} ✓
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}

/** How the customer is paying, and whether the money is in. */
function PaymentBadge({ order: o }: { order: Order }) {
  if (!o.payment_method) return null;
  const online = o.payment_method === "online";
  const Icon = online ? Smartphone : Banknote;
  const text = o.is_paid
    ? `${online ? "UPI" : "Cash"} · paid ✓`
    : online
      ? "UPI · check your UPI app"
      : "Cash · collect at counter";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs ${
        o.is_paid ? "bg-veg/15 text-veg" : "bg-honey/15 text-honey"
      }`}
    >
      <Icon className="h-3.5 w-3.5" /> {text}
    </span>
  );
}

/** "Ready by 7:45 PM · 8 min left", turning red once the promised time has passed. */
function ReadyBy({ order, now }: { order: Order; now: number }) {
  const at = readyAt(order);
  if (!at) return null;
  const left = Math.round((at.getTime() - now) / 60_000);
  return (
    <p
      className={`mt-3 flex items-center gap-1.5 text-sm ${left < 0 ? "text-[#f0a58a]" : "text-sky-300"}`}
      aria-live="polite"
    >
      <Clock className="h-4 w-4" /> Ready by {clock(at)} ·{" "}
      {left > 0 ? `${left} min left` : left === 0 ? "due now" : `${-left} min late`}
    </p>
  );
}
