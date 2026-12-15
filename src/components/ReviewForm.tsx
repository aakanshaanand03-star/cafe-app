"use client";

import { useState } from "react";
import { AlertCircle, Loader2, Star } from "lucide-react";
import { submitReview } from "@/app/review/actions";

const WORDS = ["", "Not good", "Could be better", "It was okay", "Good!", "Loved it!"];

/**
 * Tap 1 to 5 stars, optionally say why, and send. Used in the pop-up on the website and on the
 * review page that the WhatsApp thank-you message links to.
 */
export function ReviewForm({
  token,
  firstName,
  onDone,
}: {
  token: string;
  firstName: string | null;
  onDone?: (result: "saved" | "already") => void;
}) {
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const shown = hover || rating;

  const send = async () => {
    if (!rating) return setError("Tap a star to rate.");
    setBusy(true);
    setError(null);
    try {
      const result = await submitReview(token, rating, comment);
      if (result.ok) {
        setSaved(true);
        onDone?.("saved");
      } else if (/already rated/i.test(result.reason)) {
        onDone?.("already");
        setError(result.reason);
      } else setError(result.reason);
    } catch {
      setError("Couldn't save your rating. Check the internet and try again.");
    }
    setBusy(false);
  };

  if (saved) {
    return (
      <div className="py-4 text-center" role="status">
        <p className="text-4xl">💛</p>
        <p className="mt-3 font-display text-2xl text-foam">Thank you{firstName ? `, ${firstName}` : ""}!</p>
        <p className="mt-2 text-sm text-latte/70">Your {rating}-star rating helps other people find us.</p>
      </div>
    );
  }

  return (
    <div>
      <div
        role="radiogroup"
        aria-label="Your rating"
        className="flex justify-center gap-1.5"
        onMouseLeave={() => setHover(0)}
      >
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={rating === n}
            aria-label={`${n} star${n > 1 ? "s" : ""}`}
            onClick={() => {
              setRating(n);
              setError(null);
            }}
            onMouseEnter={() => setHover(n)}
            className="rounded-full p-1.5 transition-transform active:scale-90"
          >
            <Star
              className={`h-10 w-10 transition-colors ${n <= shown ? "fill-honey text-honey" : "text-latte/30"}`}
              strokeWidth={1.5}
            />
          </button>
        ))}
      </div>
      <p className="mt-2 h-5 text-center text-sm text-honey" aria-live="polite">
        {WORDS[shown]}
      </p>

      <label className="mt-4 block">
        <span className="sr-only">Comment (optional)</span>
        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          maxLength={500}
          rows={3}
          placeholder="Tell us what you liked or what we can do better (optional)"
          className="w-full resize-none rounded-2xl border border-latte/20 bg-black/30 px-4 py-3 text-sm text-foam placeholder:text-latte/40 focus:border-honey focus:outline-none"
        />
      </label>

      {error && (
        <p role="alert" className="mt-2 flex items-start gap-1.5 text-sm text-[#f0a58a]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {error}
        </p>
      )}

      <button
        type="button"
        onClick={send}
        disabled={busy}
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-honey px-5 py-3.5 font-medium text-espresso disabled:opacity-60"
      >
        {busy && <Loader2 className="h-4 w-4 animate-spin" />}
        {rating ? `Submit ${rating}-star rating` : "Submit rating"}
      </button>
    </div>
  );
}
