"use client";

import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BellRing, ChefHat, CheckCheck, Loader2, MessageSquareText, X } from "lucide-react";
import { getBrowserSupabase } from "@/lib/supabase-browser";
import { formatPrice } from "@/lib/whatsapp";

type Status = "new" | "preparing" | "served" | "cancelled";
type Order = {
  id: string;
  order_no: number;
  table_no: number;
  items: { id: string; name: string; price: number; qty: number }[];
  subtotal: number;
  coupon_code: string | null;
  discount: number;
  total: number;
  note: string | null;
  status: Status;
  created_at: string;
};

const STATUS: Record<Status, { label: string; className: string }> = {
  new: { label: "New", className: "bg-honey text-espresso" },
  preparing: { label: "Preparing", className: "bg-sky-400/20 text-sky-300" },
  served: { label: "Served", className: "bg-veg/20 text-veg" },
  cancelled: { label: "Cancelled", className: "bg-latte/10 text-latte/50" },
};

const toOrder = (o: Record<string, unknown>) =>
  ({
    ...o,
    subtotal: Number(o.subtotal),
    discount: Number(o.discount),
    total: Number(o.total),
    order_no: Number(o.order_no),
  }) as Order;

const timeAgo = (iso: string, now: number) => {
  const mins = Math.max(0, Math.round((now - new Date(iso).getTime()) / 60000));
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  return new Date(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });
};

/** A short two-note chime for new orders (no sound file needed). */
function chime() {
  try {
    const ctx = new AudioContext();
    [880, 1320].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, ctx.currentTime + i * 0.18);
      gain.gain.exponentialRampToValueAtTime(0.3, ctx.currentTime + i * 0.18 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.18 + 0.5);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.18);
      osc.stop(ctx.currentTime + i * 0.18 + 0.55);
    });
  } catch {
    // Sound is a bonus; the order still shows up.
  }
}

/**
 * Live list of table orders from the last 24 hours. New orders arrive instantly (Supabase Realtime),
 * ring a chime and glow until the kitchen starts them.
 */
export function OrdersBoard({ cafeId, onNewCount }: { cafeId: string; onNewCount: (n: number) => void }) {
  const supabase = getBrowserSupabase();
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [view, setView] = useState<"active" | "all">("active");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  // Orders that arrived while this screen was open glow until someone acts on them.
  const [fresh, setFresh] = useState<ReadonlySet<string>>(() => new Set());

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
    if (status === "cancelled" && !window.confirm(`Cancel order #${order.order_no} for table ${order.table_no}?`))
      return;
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

  if (!orders) {
    return (
      <div className="grid h-40 place-items-center text-latte/60">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }

  const shown = view === "active" ? orders.filter((o) => o.status === "new" || o.status === "preparing") : orders;
  const todayTotal = orders.filter((o) => o.status !== "cancelled").reduce((sum, o) => sum + o.total, 0);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          {(["active", "all"] as const).map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              aria-pressed={view === v}
              className={`rounded-full border px-4 py-2 text-sm ${view === v ? "border-honey bg-honey/10 text-honey" : "border-latte/15 text-latte/70"}`}
            >
              {v === "active"
                ? `To do (${orders.filter((o) => o.status === "new" || o.status === "preparing").length})`
                : `Last 24 h (${orders.length})`}
            </button>
          ))}
        </div>
        <p className="text-sm text-latte/60">
          Sales, last 24 h: <span className="text-foam tabular-nums">{formatPrice(todayTotal)}</span>
        </p>
      </div>
      <p className="mt-3 flex items-center gap-1.5 text-xs text-latte/45">
        <BellRing className="h-3.5 w-3.5" /> New orders appear here instantly with a chime. Keep this page open.
      </p>

      {shown.length === 0 ? (
        <p className="mt-10 text-center text-latte/50">
          {view === "active" ? "No orders waiting. Nice and calm ☕" : "No orders in the last 24 hours yet."}
        </p>
      ) : (
        <ul className="mt-5 grid gap-3 sm:grid-cols-2">
          <AnimatePresence initial={false}>
            {shown.map((o) => {
              const glow = o.status === "new" && fresh.has(o.id);
              return (
                <motion.li
                  key={o.id}
                  layout
                  initial={{ opacity: 0, y: -20, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.97 }}
                  className={`rounded-2xl border p-4 ${
                    o.status === "new"
                      ? `border-honey/60 bg-honey/[0.07] ${glow ? "shadow-[0_0_30px_rgba(230,177,94,0.35)]" : ""}`
                      : "border-latte/10 bg-roast/60"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-display text-3xl leading-none text-foam">Table {o.table_no}</p>
                      <p className="mt-1 text-xs text-latte/50">
                        #{o.order_no} · {timeAgo(o.created_at, now)}
                      </p>
                    </div>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${STATUS[o.status].className}`}>
                      {STATUS[o.status].label}
                    </span>
                  </div>

                  <ul className="mt-3 space-y-1 text-sm">
                    {o.items.map((it) => (
                      <li key={it.id} className="flex justify-between gap-3 text-latte/90">
                        <span>
                          <span className="font-semibold text-foam tabular-nums">{it.qty}×</span> {it.name}
                        </span>
                        <span className="text-latte/50 tabular-nums">{formatPrice(it.price * it.qty)}</span>
                      </li>
                    ))}
                  </ul>
                  {o.note && (
                    <p className="mt-3 flex items-start gap-2 rounded-xl bg-black/30 px-3 py-2 text-sm text-honey">
                      <MessageSquareText className="mt-0.5 h-4 w-4 shrink-0" /> {o.note}
                    </p>
                  )}
                  <div className="mt-3 flex items-baseline justify-between border-t border-latte/10 pt-3 text-sm">
                    <span className="text-latte/60">
                      {o.coupon_code ? `${o.coupon_code} −${formatPrice(o.discount)}` : "Total"}
                    </span>
                    <span className="font-display text-xl text-foam tabular-nums">{formatPrice(o.total)}</span>
                  </div>

                  {(o.status === "new" || o.status === "preparing") && (
                    <div className="mt-3 flex gap-2">
                      {o.status === "new" ? (
                        <button
                          onClick={() => setStatus(o, "preparing")}
                          disabled={busyId === o.id}
                          className="flex flex-1 items-center justify-center gap-2 rounded-full bg-honey py-2.5 text-sm font-medium text-espresso disabled:opacity-60"
                        >
                          <ChefHat className="h-4 w-4" /> Start preparing
                        </button>
                      ) : (
                        <button
                          onClick={() => setStatus(o, "served")}
                          disabled={busyId === o.id}
                          className="flex flex-1 items-center justify-center gap-2 rounded-full bg-veg py-2.5 text-sm font-medium text-black disabled:opacity-60"
                        >
                          <CheckCheck className="h-4 w-4" /> Mark served
                        </button>
                      )}
                      <button
                        onClick={() => setStatus(o, "cancelled")}
                        disabled={busyId === o.id}
                        aria-label={`Cancel order ${o.order_no}`}
                        className="rounded-full border border-latte/15 px-3 text-latte/60 hover:text-[#f0a58a]"
                      >
                        <X className="h-4 w-4" />
                      </button>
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
