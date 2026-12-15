import { Quote } from "lucide-react";
import type { ReviewSummary } from "@/lib/types";
import { Stars } from "@/components/StarRating";
import { Reveal } from "@/components/Reveal";

const when = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", { month: "short", year: "numeric", timeZone: "Asia/Kolkata" });

/** The cafe's rating out of 5 from real customers (only people who completed an order can rate), and their words. */
export function GuestReviews({ reviews }: { reviews: ReviewSummary }) {
  if (!reviews.average) return null;
  return (
    <div className="grid gap-10 lg:grid-cols-[0.8fr_1.6fr] lg:items-start">
      <Reveal>
        <p className="text-xs tracking-[0.35em] text-honey/80 uppercase">What guests say</p>
        <p className="mt-4 flex items-baseline gap-2">
          <span className="font-display text-7xl font-semibold text-foam">{reviews.average.toFixed(1)}</span>
          <span className="font-display text-2xl text-latte/50">/ 5</span>
        </p>
        <div className="mt-3">
          <Stars value={reviews.average} className="h-5 w-5" />
        </div>
        <p className="mt-3 text-sm text-latte/60">
          From {reviews.count} rating{reviews.count > 1 ? "s" : ""} by guests after their orders.
        </p>
      </Reveal>

      {reviews.latest.length > 0 && (
        <ul className="grid gap-4 sm:grid-cols-2">
          {reviews.latest.map((r, i) => (
            <li key={r.id}>
              <Reveal delay={i * 0.06} className="h-full rounded-3xl border border-latte/10 bg-roast/50 p-5">
                <div className="flex items-center justify-between gap-3">
                  <Stars value={r.rating} />
                  <Quote className="h-4 w-4 text-honey/40" />
                </div>
                <p className="mt-3 text-sm leading-relaxed text-latte/85">{r.comment}</p>
                <p className="mt-4 text-xs text-latte/50">
                  {r.customer_name ?? "Guest"} · {when(r.created_at)}
                </p>
              </Reveal>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
