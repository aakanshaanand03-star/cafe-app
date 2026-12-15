"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Download, Loader2, Phone, RefreshCw, Search } from "lucide-react";
import { getBrowserSupabase } from "@/lib/supabase-browser";
import { formatPrice } from "@/lib/whatsapp";
import { buildXlsx } from "@/lib/xlsx";
import { inputClass } from "@/components/admin/ui";

type OrderRow = {
  order_no: number;
  ref: string;
  created_at: string;
  paid_at: string | null;
  table_no: number | null;
  customer_name: string | null;
  customer_phone: string;
  items: { name: string; qty: number }[];
  total: number;
  payment_method: "online" | "cash" | null;
  is_paid: boolean;
  status: string;
};

type Customer = {
  phone: string;
  name: string | null;
  orders: number;
  paid: number;
  unpaid: number;
  first: Date;
  last: Date;
};

const PAGE = 1000;
const prettyPhone = (p: string) => `+91 ${p.slice(0, 5)} ${p.slice(5)}`;
const day = (d: Date) => d.toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
const STATUS: Record<string, string> = {
  new: "New",
  confirmed: "Preparing",
  served: "Ready",
  paid: "Completed",
  cancelled: "Cancelled",
};

/** One line per customer (by WhatsApp number), from every order since the cafe started taking them. */
function toCustomers(orders: OrderRow[]): Customer[] {
  const byPhone = new Map<string, Customer>();
  // Oldest first, so the newest name a customer gave wins.
  for (const o of [...orders].sort((a, b) => a.created_at.localeCompare(b.created_at))) {
    if (o.status === "cancelled") continue;
    const at = new Date(o.created_at);
    const c = byPhone.get(o.customer_phone) ?? {
      phone: o.customer_phone,
      name: null,
      orders: 0,
      paid: 0,
      unpaid: 0,
      first: at,
      last: at,
    };
    c.name = o.customer_name ?? c.name;
    c.orders += 1;
    if (o.is_paid) c.paid += o.total;
    else c.unpaid += o.total;
    c.last = at;
    byPhone.set(o.customer_phone, c);
  }
  return [...byPhone.values()].sort((a, b) => b.last.getTime() - a.last.getTime());
}

/**
 * Every customer the cafe has had: name, WhatsApp number, how many orders, how much they've paid.
 * Kept in the cafe's database, and downloadable as an Excel file with a Customers and an Orders sheet.
 */
export function Customers({ cafeId, cafeName }: { cafeId: string; cafeName: string }) {
  const supabase = getBrowserSupabase();
  const [orders, setOrders] = useState<OrderRow[] | null>(null);
  const [error, setError] = useState(false);
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const all: OrderRow[] = [];
    for (let from = 0; ; from += PAGE) {
      const { data, error } = await supabase
        .from("orders")
        .select(
          "order_no, ref, created_at, paid_at, table_no, customer_name, customer_phone, items, total, payment_method, is_paid, status",
        )
        .eq("cafe_id", cafeId)
        .order("created_at", { ascending: false })
        .range(from, from + PAGE - 1);
      if (error) return setError(true);
      all.push(...data.map((o) => ({ ...o, total: Number(o.total), order_no: Number(o.order_no) })));
      if (data.length < PAGE) break;
    }
    setError(false);
    setOrders(all);
  }, [supabase, cafeId]);

  useEffect(() => {
    // Loading is async; state is only set once the data arrives.
    const run = async () => load();
    run();
  }, [load]);

  const customers = useMemo(() => toCustomers(orders ?? []), [orders]);
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    const digits = q.replace(/\D/g, "");
    return customers.filter(
      (c) => !q || (c.name ?? "").toLowerCase().includes(q) || (digits.length > 0 && c.phone.includes(digits)),
    );
  }, [customers, query]);

  const download = () => {
    if (!orders) return;
    setBusy(true);
    const blob = buildXlsx([
      {
        name: "Customers",
        columns: [
          { header: "Name", width: 24 },
          { header: "WhatsApp number", width: 18 },
          { header: "Orders", width: 9 },
          { header: "Amount paid", width: 14 },
          { header: "Not paid yet", width: 14 },
          { header: "First order", width: 22 },
          { header: "Last order", width: 22 },
        ],
        rows: customers.map((c) => [
          c.name ?? "",
          `+91 ${c.phone}`,
          c.orders,
          { rupees: c.paid },
          { rupees: c.unpaid },
          { date: c.first },
          { date: c.last },
        ]),
      },
      {
        name: "Orders",
        columns: [
          { header: "Date", width: 22 },
          { header: "Order", width: 9 },
          { header: "Name", width: 24 },
          { header: "WhatsApp number", width: 18 },
          { header: "Table", width: 8 },
          { header: "Items", width: 48 },
          { header: "Amount", width: 11 },
          { header: "Payment", width: 10 },
          { header: "Paid", width: 7 },
          { header: "Paid on", width: 22 },
          { header: "Status", width: 12 },
        ],
        rows: orders.map((o) => [
          { date: new Date(o.created_at) },
          `#${o.ref}`,
          o.customer_name ?? "",
          `+91 ${o.customer_phone}`,
          o.table_no,
          o.items.map((i) => `${i.qty} × ${i.name}`).join(", "),
          { rupees: o.total },
          o.payment_method === "online" ? "UPI" : o.payment_method === "cash" ? "Cash" : "",
          o.is_paid ? "Yes" : "No",
          o.paid_at ? { date: new Date(o.paid_at) } : null,
          STATUS[o.status] ?? o.status,
        ]),
      },
    ]);
    const stamp = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${cafeName.replace(/[^A-Za-z0-9]+/g, "-")}-customers-${stamp}.xlsx`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
    setBusy(false);
  };

  if (error) {
    return (
      <p className="rounded-2xl border border-latte/15 p-5 text-latte/80">
        Couldn&apos;t load your customers. Check your internet and refresh.
      </p>
    );
  }
  if (!orders) {
    return (
      <div className="grid h-40 place-items-center text-latte/60">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }

  const collected = customers.reduce((n, c) => n + c.paid, 0);
  const pending = customers.reduce((n, c) => n + c.unpaid, 0);

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl text-foam">Your customers</h2>
          <p className="mt-1 text-sm text-latte/60">Everyone who has ordered, since the start.</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => load()}
            aria-label="Refresh"
            className="rounded-full border border-latte/20 p-3 text-latte/70 hover:text-foam"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
          <button
            onClick={download}
            disabled={busy || orders.length === 0}
            className="flex items-center gap-2 rounded-full bg-honey px-5 py-3 text-sm font-medium text-espresso disabled:opacity-50"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />} Download Excel
          </button>
        </div>
      </div>

      <dl className="mt-5 grid grid-cols-3 gap-2">
        {[
          ["Customers", String(customers.length)],
          ["Amount paid", formatPrice(collected)],
          ["Not paid yet", formatPrice(pending)],
        ].map(([label, value]) => (
          <div key={label} className="rounded-2xl border border-latte/10 bg-roast/50 p-3">
            <dt className="text-[11px] text-latte/55">{label}</dt>
            <dd className="mt-1 font-display text-xl text-foam tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="relative mt-4">
        <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-latte/40" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by name or number"
          aria-label="Search customers"
          className={`${inputClass} pl-11`}
        />
      </div>

      {shown.length === 0 ? (
        <p className="mt-8 text-center text-sm text-latte/55">
          {customers.length === 0 ? "No customers yet. They'll appear here after their first order." : "No match."}
        </p>
      ) : (
        <div className="mt-4 overflow-x-auto rounded-2xl border border-latte/10">
          <table className="w-full text-sm">
            <thead className="bg-roast/70 text-left text-xs text-latte/60">
              <tr>
                <th className="px-3 py-2.5 font-normal sm:px-4">Name</th>
                <th className="px-2 py-2.5 font-normal sm:px-4">WhatsApp</th>
                <th className="px-2 py-2.5 text-right font-normal sm:px-4">Orders</th>
                <th className="px-3 py-2.5 text-right font-normal sm:px-4">Paid</th>
                <th className="hidden px-4 py-2.5 text-right font-normal sm:table-cell">Last order</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-latte/10">
              {shown.map((c) => (
                <tr key={c.phone}>
                  <td className="px-3 py-3 text-foam sm:px-4">{c.name ?? <span className="text-latte/40">—</span>}</td>
                  <td className="px-2 py-3 sm:px-4">
                    <a
                      href={`https://wa.me/91${c.phone}`}
                      aria-label={`WhatsApp ${prettyPhone(c.phone)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs whitespace-nowrap text-[#5ee08f] tabular-nums sm:text-sm"
                    >
                      <Phone className="hidden h-3.5 w-3.5 sm:block" /> {prettyPhone(c.phone)}
                    </a>
                  </td>
                  <td className="px-2 py-3 text-right text-latte tabular-nums sm:px-4">{c.orders}</td>
                  <td className="px-3 py-3 text-right whitespace-nowrap text-foam tabular-nums sm:px-4">
                    {formatPrice(c.paid)}
                    {c.unpaid > 0 && <span className="block text-[11px] text-honey">+{formatPrice(c.unpaid)} due</span>}
                  </td>
                  <td className="hidden px-4 py-3 text-right whitespace-nowrap text-latte/70 sm:table-cell">
                    {day(c.last)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-3 text-xs text-latte/45">
        Saved safely in your cafe&apos;s database; only you can see it. The Excel file has a Customers sheet and an
        Orders sheet.
      </p>
    </div>
  );
}
