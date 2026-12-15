"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import type { Session } from "@supabase/supabase-js";
import {
  ClipboardList,
  ExternalLink,
  MessageCircle,
  KeyRound,
  Loader2,
  LogOut,
  QrCode,
  Star,
  Ticket,
  Users,
  UtensilsCrossed,
} from "lucide-react";
import { getBrowserSupabase } from "@/lib/supabase-browser";
import { publishChanges } from "@/app/admin/actions";
import { OffersEditor, type AdminOffer, type PickerDish } from "@/components/admin/OffersEditor";
import { inputClass } from "@/components/admin/ui";
import { TableQRCodes } from "@/components/admin/TableQRCodes";
import { MenuEditor } from "@/components/admin/MenuEditor";
import { Customers } from "@/components/admin/Customers";
import { CustomerReplies } from "@/components/admin/CustomerReplies";
import { OrdersBoard } from "@/components/admin/OrdersBoard";
import { Reviews } from "@/components/admin/Reviews";

/** Signs the owner in (the session is remembered on this device), then shows the dashboard. */
export function AdminApp({ accessCode, autoWhatsApp }: { accessCode: string | null; autoWhatsApp: boolean }) {
  const supabase = getBrowserSupabase();
  // undefined = still checking this device for a saved sign-in.
  const [session, setSession] = useState<Session | null | undefined>(undefined);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, [supabase]);

  return (
    <main className="mx-auto min-h-svh max-w-3xl px-4 py-8 sm:px-6">
      {session === undefined ? (
        <div className="grid min-h-[60svh] place-items-center text-latte/60">
          <Loader2 className="h-6 w-6 animate-spin" />
        </div>
      ) : session ? (
        <Dashboard session={session} accessCode={accessCode} autoWhatsApp={autoWhatsApp} />
      ) : (
        <Login />
      )}
    </main>
  );
}

function Login() {
  const supabase = getBrowserSupabase();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (error) setError("That email and password don't match. Please try again.");
  };

  return (
    <div className="mx-auto mt-[8svh] max-w-sm">
      <p className="text-xs tracking-[0.35em] text-honey/80 uppercase">Owner dashboard</p>
      <h1 className="mt-3 font-display text-4xl text-foam">Welcome back</h1>
      <p className="mt-2 text-sm text-latte/60">Sign in to reply to orders and update your cafe.</p>
      <form onSubmit={submit} className="mt-8 space-y-4">
        <label className="block">
          <span className="mb-1.5 block text-sm text-latte/80">Email</span>
          <input
            type="email"
            required
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={inputClass}
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm text-latte/80">Password</span>
          <input
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={inputClass}
          />
        </label>
        {error && (
          <p role="alert" className="text-sm text-[#f0a58a]">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={busy}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-honey py-3.5 font-medium text-espresso transition-opacity disabled:opacity-60"
        >
          {busy && <Loader2 className="h-4 w-4 animate-spin" />} Sign in
        </button>
      </form>
    </div>
  );
}

type Tab = "orders" | "menu" | "customers" | "reviews" | "replies" | "offers" | "tables" | "account";

function Dashboard({
  session,
  accessCode,
  autoWhatsApp,
}: {
  session: Session;
  accessCode: string | null;
  autoWhatsApp: boolean;
}) {
  const supabase = getBrowserSupabase();
  const [tab, setTab] = useState<Tab>("orders");
  const [newOrders, setNewOrders] = useState(0);
  const [state, setState] = useState<
    | { status: "loading" }
    | { status: "error"; message: string }
    | {
        status: "ready";
        cafeId: string;
        cafeName: string;
        tableCount: number;
        offers: AdminOffer[];
        dishes: PickerDish[];
      }
  >({ status: "loading" });

  const load = useCallback(async () => {
    const owner = await supabase.from("cafe_owners").select("cafe_id, cafes(name, table_count)").limit(1).maybeSingle();
    if (owner.error || !owner.data) {
      setState({ status: "error", message: "This account isn't linked to a cafe yet." });
      return;
    }
    const cafeId = owner.data.cafe_id as string;
    const cafe = owner.data.cafes as unknown as { name: string; table_count: number } | null;
    const cafeName = cafe?.name ?? "Your cafe";
    const [offers, items, categories] = await Promise.all([
      supabase.from("offers").select("*").eq("cafe_id", cafeId).order("created_at"),
      supabase
        .from("menu_items")
        .select("id, name, price, category_id, subcategory")
        .eq("cafe_id", cafeId)
        .order("sort_order"),
      supabase.from("menu_categories").select("id, name, sort_order").eq("cafe_id", cafeId).order("sort_order"),
    ]);
    if (offers.error || items.error || categories.error) {
      setState({ status: "error", message: "Couldn't load your cafe. Check your internet and refresh." });
      return;
    }
    const order = new Map(categories.data.map((c, i) => [c.id, i]));
    const names = new Map(categories.data.map((c) => [c.id, c.name as string]));
    setState({
      status: "ready",
      cafeId,
      cafeName,
      tableCount: cafe?.table_count ?? 10,
      offers: offers.data.map((o) => ({
        ...o,
        discount_value: o.discount_value == null ? null : Number(o.discount_value),
      })),
      dishes: [...items.data]
        .sort((a, b) => (order.get(a.category_id) ?? 0) - (order.get(b.category_id) ?? 0))
        .map((i) => ({
          id: i.id,
          name: i.name,
          price: Number(i.price),
          category: names.get(i.category_id) ?? "Other",
          subcategory: i.subcategory,
        })),
    });
  }, [supabase]);

  useEffect(() => {
    // Loading is async; state is only set once the data arrives.
    const run = async () => load();
    run();
  }, [load]);

  /** Saves are already in the database; this makes the public site show them immediately. */
  const publish = useCallback(async () => {
    const { data } = await supabase.auth.getSession();
    if (data.session) await publishChanges(data.session.access_token);
  }, [supabase]);

  return (
    <>
      <header className="flex items-center justify-between gap-4 print:hidden">
        <div className="min-w-0">
          <p className="text-xs tracking-[0.3em] text-honey/80 uppercase">Owner dashboard</p>
          <h1 className="truncate font-display text-3xl text-foam">
            {state.status === "ready" ? state.cafeName : "Your cafe"}
          </h1>
        </div>
        <Link
          href="/"
          target="_blank"
          className="flex shrink-0 items-center gap-1.5 rounded-full border border-latte/20 px-4 py-2 text-sm text-latte hover:border-honey hover:text-honey"
        >
          Website <ExternalLink className="h-3.5 w-3.5" />
        </Link>
      </header>

      <nav
        className="-mx-4 mt-6 flex gap-2 overflow-x-auto border-b border-latte/10 px-4 pb-3 sm:mx-0 sm:px-0 print:hidden"
        aria-label="Dashboard sections"
      >
        {(
          [
            ["orders", "Orders", ClipboardList],
            ["menu", "Menu", UtensilsCrossed],
            ["customers", "Customers", Users],
            ["reviews", "Reviews", Star],
            ["replies", "Replies", MessageCircle],
            ["offers", "Offers", Ticket],
            ["tables", "Table QR", QrCode],
            ["account", "Account", KeyRound],
          ] as const
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            aria-current={tab === id ? "page" : undefined}
            className={`flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm transition-colors ${
              tab === id ? "bg-honey text-espresso" : "text-latte/70 hover:text-foam"
            }`}
          >
            <Icon className="h-4 w-4" /> {label}
            {id === "orders" && newOrders > 0 && (
              <span className="grid h-5 min-w-5 place-items-center rounded-full bg-[#e0533d] px-1 text-[11px] font-semibold text-white">
                {newOrders}
              </span>
            )}
          </button>
        ))}
      </nav>

      <section className="mt-6">
        {tab === "account" ? (
          <Account email={session.user.email ?? ""} />
        ) : state.status === "loading" ? (
          <div className="grid h-40 place-items-center text-latte/60">
            <Loader2 className="h-6 w-6 animate-spin" />
          </div>
        ) : state.status === "error" ? (
          <p className="rounded-2xl border border-latte/15 p-5 text-latte/80">{state.message}</p>
        ) : tab === "orders" ? null : tab === "menu" ? (
          <MenuEditor
            cafeId={state.cafeId}
            onSaved={async () => {
              await load();
              await publish();
            }}
          />
        ) : tab === "customers" ? (
          <Customers cafeId={state.cafeId} cafeName={state.cafeName} />
        ) : tab === "reviews" ? (
          <Reviews cafeId={state.cafeId} onChanged={publish} />
        ) : tab === "replies" ? (
          <CustomerReplies cafeId={state.cafeId} />
        ) : tab === "tables" ? (
          <TableQRCodes
            cafeId={state.cafeId}
            cafeName={state.cafeName}
            tableCount={state.tableCount}
            accessCode={accessCode}
            onSaved={(n) => setState({ ...state, tableCount: n })}
          />
        ) : (
          <OffersEditor
            cafeId={state.cafeId}
            offers={state.offers}
            dishes={state.dishes}
            onSaved={async () => {
              await load();
              await publish();
            }}
          />
        )}
        {/* Kept mounted on every tab so new orders still chime while the owner is elsewhere. */}
        {state.status === "ready" && (
          <div hidden={tab !== "orders"}>
            <OrdersBoard cafeId={state.cafeId} onNewCount={setNewOrders} autoWhatsApp={autoWhatsApp} />
          </div>
        )}
      </section>
    </>
  );
}

function Account({ email }: { email: string }) {
  const supabase = getBrowserSupabase();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (password.length < 10) return setMessage({ ok: false, text: "Use at least 10 characters." });
    if (password !== confirm) return setMessage({ ok: false, text: "The two passwords don't match." });
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) return setMessage({ ok: false, text: error.message });
    setPassword("");
    setConfirm("");
    setMessage({ ok: true, text: "Password changed. Use the new one next time you sign in." });
  };

  return (
    <div className="space-y-8">
      <div className="rounded-2xl border border-latte/15 p-5">
        <p className="text-sm text-latte/60">Signed in as</p>
        <p className="mt-1 text-foam">{email}</p>
        <button
          onClick={() => supabase.auth.signOut()}
          className="mt-4 flex items-center gap-2 rounded-full border border-latte/20 px-4 py-2 text-sm text-latte hover:border-honey hover:text-honey"
        >
          <LogOut className="h-4 w-4" /> Sign out
        </button>
      </div>

      <form onSubmit={submit} className="space-y-4 rounded-2xl border border-latte/15 p-5">
        <h2 className="font-display text-2xl text-foam">Change password</h2>
        <input
          type="password"
          autoComplete="new-password"
          placeholder="New password"
          aria-label="New password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className={inputClass}
        />
        <input
          type="password"
          autoComplete="new-password"
          placeholder="Type it again"
          aria-label="Confirm new password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          className={inputClass}
        />
        {message && (
          <p role="status" className={`text-sm ${message.ok ? "text-veg" : "text-[#f0a58a]"}`}>
            {message.text}
          </p>
        )}
        <button
          type="submit"
          disabled={busy}
          className="rounded-full bg-honey px-6 py-3 text-sm font-medium text-espresso disabled:opacity-60"
        >
          Save new password
        </button>
      </form>
    </div>
  );
}
