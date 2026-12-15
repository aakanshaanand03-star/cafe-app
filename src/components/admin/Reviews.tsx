"use client";

import { useCallback, useEffect, useState } from "react";
import { Eye, EyeOff, Loader2, RefreshCw, Star } from "lucide-react";
import { getBrowserSupabase } from "@/lib/supabase-browser";
import { Stars } from "@/components/StarRating";

type Review = {
  id: string;
  rating: number;
  comment: string | null;
  customer_name: string | null;
  is_hidden: boolean;
  created_at: string;
  orders: { ref: string; customer_phone: string; customer_name: string | null; table_no: number | null } | null;
};

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  });

/**
 * Every star rating customers gave after their order was complete: the average out of 5 (as on the
 * website), how many of each star, and each review. A rude comment can be hidden from the website;
 * its stars still count, so the average stays honest.
 */
export function Reviews({ cafeId, onChanged }: { cafeId: string; onChanged: () => void }) {
  const supabase = getBrowserSupabase();
  const [reviews, setReviews] = useState<Review[] | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    const { data } = await supabase
      .from("reviews")
      .select("id,rating,comment,customer_name,is_hidden,created_at,orders(ref,customer_phone,customer_name,table_no)")
      .eq("cafe_id", cafeId)
      .order("created_at", { ascending: false })
      .limit(1000);
    setReviews((data as unknown as Review[]) ?? []);
  }, [supabase, cafeId]);

  useEffect(() => {
    const run = async () => load();
    run();
  }, [load]);

  const toggleHidden = async (r: Review) => {
    setBusyId(r.id);
    const { error } = await supabase.from("reviews").update({ is_hidden: !r.is_hidden }).eq("id", r.id);
    if (!error) {
      setReviews((list) => (list ?? []).map((x) => (x.id === r.id ? { ...x, is_hidden: !r.is_hidden } : x)));
      onChanged();
    }
    setBusyId(null);
  };

  if (!reviews) {
    return (
      <div className="grid h-40 place-items-center text-latte/60">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }

  const count = reviews.length;
  const average = count ? reviews.reduce((sum, r) => sum + r.rating, 0) / count : 0;
  const byStar = [5, 4, 3, 2, 1].map((n) => ({ n, total: reviews.filter((r) => r.rating === n).length }));

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <p className="max-w-md text-sm text-latte/70">
          Customers rate their order (1 to 5 stars) after it&apos;s complete: from the pop-up on the website, or the
          link in your thank-you message.
        </p>
        <button
          onClick={load}
          className="flex items-center gap-1.5 rounded-full border border-latte/20 px-3.5 py-2 text-xs text-latte/80 hover:border-honey hover:text-honey"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Refresh
        </button>
      </div>

      {count === 0 ? (
        <p className="mt-10 text-center text-latte/50">
          No ratings yet. Complete an order and tap “Thank &amp; ask for rating” ⭐
        </p>
      ) : (
        <>
          <div className="mt-5 grid gap-4 rounded-2xl border border-latte/10 bg-roast/60 p-5 sm:grid-cols-[auto_1fr] sm:gap-8">
            <div>
              <p className="flex items-baseline gap-1.5">
                <span className="font-display text-5xl text-foam tabular-nums">{average.toFixed(1)}</span>
                <span className="text-latte/50">/ 5</span>
              </p>
              <Stars value={average} />
              <p className="mt-1 text-xs text-latte/55">
                {count} rating{count > 1 ? "s" : ""} · shown on your website
              </p>
            </div>
            <ul className="space-y-1.5" aria-label="Ratings by stars">
              {byStar.map(({ n, total }) => (
                <li key={n} className="flex items-center gap-2 text-xs text-latte/70">
                  <span className="flex w-7 items-center gap-0.5 tabular-nums">
                    {n} <Star className="h-3 w-3 fill-honey text-honey" />
                  </span>
                  <span className="h-2 flex-1 overflow-hidden rounded-full bg-latte/10">
                    <span
                      className="block h-full rounded-full bg-honey"
                      style={{ width: `${(total / count) * 100}%` }}
                    />
                  </span>
                  <span className="w-6 text-right tabular-nums">{total}</span>
                </li>
              ))}
            </ul>
          </div>

          <ul className="mt-5 space-y-3">
            {reviews.map((r) => (
              <li
                key={r.id}
                className={`rounded-2xl border p-4 ${r.is_hidden ? "border-latte/10 opacity-60" : "border-latte/15 bg-roast/40"}`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Stars value={r.rating} />
                  <span className="text-xs text-latte/50">{when(r.created_at)}</span>
                </div>
                {r.comment ? (
                  <p className="mt-2 text-sm text-latte/90">{r.comment}</p>
                ) : (
                  <p className="mt-2 text-sm text-latte/40 italic">No comment, just stars</p>
                )}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-latte/60">
                  <span>
                    {r.orders?.customer_name ?? r.customer_name ?? "Guest"}
                    {r.orders && ` · +91 ${r.orders.customer_phone} · Order #${r.orders.ref}`}
                    {r.orders?.table_no ? ` · Table ${r.orders.table_no}` : ""}
                  </span>
                  {r.comment && (
                    <button
                      onClick={() => toggleHidden(r)}
                      disabled={busyId === r.id}
                      className="flex items-center gap-1.5 rounded-full border border-latte/20 px-3 py-1.5 hover:border-honey hover:text-honey disabled:opacity-60"
                    >
                      {r.is_hidden ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                      {r.is_hidden ? "Show on website" : "Hide comment"}
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
