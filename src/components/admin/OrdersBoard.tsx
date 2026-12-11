"use client";

import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BellRing, Check, Image as ImageIcon, Loader2, Phone, X } from "lucide-react";
import { getBrowserSupabase } from "@/lib/supabase-browser";
import { formatPrice } from "@/lib/whatsapp";
import { SITE_URL } from "@/lib/site";
import { WhatsAppIcon } from "@/components/icons";
import { drawThanksPoster } from "@/components/admin/cards";

type Status = "new" | "confirmed" | "served" | "paid" | "cancelled";
type Order = {
  id: string;
  order_no: number;
  ref: string;
  table_no: number | null;
  customer_phone: string;
  items: { id: string; name: string; price: number; qty: number }[];
  subtotal: number;
  coupon_code: string | null;
  discount: number;
  total: number;
  status: Status;
  created_at: string;
};
type CafeInfo = { name: string; instagram: string | null; place: string };

const STATUS: Record<Status, { label: string; className: string }> = {
  new: { label: "New", className: "bg-honey text-espresso" },
  confirmed: { label: "Confirmed", className: "bg-sky-400/20 text-sky-300" },
  served: { label: "Served · unpaid", className: "bg-violet-400/20 text-violet-300" },
  paid: { label: "Paid", className: "bg-veg/20 text-veg" },
  cancelled: { label: "Cancelled", className: "bg-latte/10 text-latte/50" },
};
const ACTIVE: Status[] = ["new", "confirmed", "served"];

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

function messages(o: Order, cafe: CafeInfo) {
  const site = SITE_URL ?? window.location.origin;
  const pay = new URLSearchParams({ amount: String(Math.round(o.total)), order: o.ref });
  if (o.table_no) pay.set("table", String(o.table_no));
  return {
    confirm: `✅ *Order #${o.ref} confirmed!*\n\nThank you for ordering at ${cafe.name}. We're preparing your food now${
      o.table_no ? ` and will serve it at Table ${o.table_no} shortly` : ""
    }. 🍽️`,
    bill: `🍽️ Your food has been served${o.table_no ? ` at Table ${o.table_no}` : ""}. Enjoy your meal!\n\n🧾 *Your bill: ${formatPrice(
      o.total,
    )}*\nTap to pay with any UPI app (GPay, PhonePe, Paytm):\n${site}/pay?${pay}\n\nOr pay at the counter.`,
    thanks: `💛 *Payment received, thank you!*\n\nThank you for spending your time with us at ${cafe.name}. We hope you enjoyed it. Visit again soon! ☕${
      cafe.instagram ? `\n\n📸 instagram.com/${cafe.instagram}` : ""
    }`,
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
 * Every order customers sent on WhatsApp in the last 24 hours, newest first: table, the customer's
 * WhatsApp number, dishes and total. New orders appear live with a chime. Each step button opens the
 * customer's chat with the right message typed in and moves the order along.
 */
export function OrdersBoard({ cafeId, onNewCount }: { cafeId: string; onNewCount: (n: number) => void }) {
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

  const setStatus = async (order: Order, status: Status) => {
    setBusyId(order.id);
    setFresh((set) => {
      const next = new Set(set);
      next.delete(order.id);
      return next;
    });
    const { data, error } = await supabase.from("orders").update({ status }).eq("id", order.id).select().single();
    if (!error && data) setOrders((list) => (list ?? []).map((o) => (o.id === order.id ? toOrder(data) : o)));
    setBusyId(null);
  };

  /** Open the customer's chat with the step's message, then move the order to its next status. */
  const step = (order: Order, kind: "confirm" | "bill" | "thanks", next: Status) => {
    if (!cafe) return;
    openChat(order.customer_phone, messages(order, cafe)[kind]);
    if (next === "paid") setJustPaid((set) => new Set(set).add(order.id));
    setStatus(order, next);
  };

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
  const sales = orders.filter((o) => o.status === "paid").reduce((sum, o) => sum + o.total, 0);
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
        <BellRing className="h-3.5 w-3.5" /> Orders appear here as customers send them on WhatsApp. Keep this page open.
      </p>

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

                  <a
                    href={`https://wa.me/91${o.customer_phone}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 inline-flex items-center gap-2 rounded-full bg-[#25D366]/10 px-3 py-1.5 text-sm text-[#5ee08f] tabular-nums"
                    aria-label={`Open WhatsApp chat with ${prettyPhone(o.customer_phone)}`}
                  >
                    <Phone className="h-3.5 w-3.5" /> {prettyPhone(o.customer_phone)}
                  </a>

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

                  {ACTIVE.includes(o.status) && (
                    <div className="mt-3 flex gap-2">
                      <button
                        disabled={busy || !cafe}
                        onClick={() =>
                          o.status === "new"
                            ? step(o, "confirm", "confirmed")
                            : o.status === "confirmed"
                              ? step(o, "bill", "served")
                              : step(o, "thanks", "paid")
                        }
                        className="flex flex-1 items-center justify-center gap-2 rounded-full bg-[#25D366] px-3 py-2.5 text-sm font-medium text-black disabled:opacity-60"
                      >
                        <WhatsAppIcon className="h-4 w-4" />
                        {o.status === "new"
                          ? "Confirm order"
                          : o.status === "confirmed"
                            ? "Food served · send bill"
                            : "Payment received · say thanks"}
                      </button>
                      {o.status !== "served" && (
                        <button
                          onClick={() =>
                            window.confirm(`Cancel order #${o.ref} (${where(o)})?`) && setStatus(o, "cancelled")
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
                        onClick={sharePoster}
                        className="flex items-center gap-2 rounded-full border border-latte/20 px-4 py-2 text-xs text-latte hover:border-honey hover:text-honey"
                      >
                        <ImageIcon className="h-3.5 w-3.5" /> Send thank-you poster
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
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      )}
    </div>
  );
}
