"use client";

import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { getPublicSupabase } from "@/lib/supabase-browser";
import { forgetOrder, ordersToRate, snoozeOrder } from "@/lib/reviews";
import { ReviewForm } from "@/components/ReviewForm";

type Ready = { token: string; ref: string; firstName: string | null; dishes: string | null };

/**
 * After an order placed on this phone is complete (food collected, bill paid), a card slides up
 * asking for a 1-5 star rating. Checks when the site opens, when the customer comes back to the tab,
 * and every minute while an order is still being prepared.
 */
export function ReviewPrompt() {
  const [ready, setReady] = useState<Ready | null>(null);
  const [waiting, setWaiting] = useState(false);

  const check = useCallback(async () => {
    const supabase = getPublicSupabase();
    let stillWaiting = false;
    for (const order of ordersToRate()) {
      const { data, error } = await supabase.rpc("review_status", { p_token: order.token });
      if (error) return; // Offline or the database is busy: try again next time.
      const row = (data as { status: string; first_name: string; dishes: string }[] | null)?.[0];
      if (!row || row.status === "reviewed" || row.status === "cancelled") {
        forgetOrder(order.token);
      } else if (row.status === "ready") {
        setReady({ token: order.token, ref: order.ref, firstName: row.first_name || null, dishes: row.dishes });
        return;
      } else stillWaiting = true;
    }
    setWaiting(stillWaiting);
  }, []);

  useEffect(() => {
    const first = setTimeout(check, 2500); // Let the page settle first.
    const onVisible = () => document.visibilityState === "visible" && check();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearTimeout(first);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [check]);

  // While food is being prepared, look again every minute so the card appears once it's served.
  useEffect(() => {
    if (!waiting || ready) return;
    const timer = setInterval(check, 60_000);
    return () => clearInterval(timer);
  }, [waiting, ready, check]);

  const close = (later: boolean) => {
    if (ready) (later ? snoozeOrder : forgetOrder)(ready.token);
    setReady(null);
  };

  return (
    <AnimatePresence>
      {ready && (
        <motion.div
          role="dialog"
          aria-label="Rate your order"
          initial={{ opacity: 0, y: 60 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 60 }}
          transition={{ type: "spring", damping: 24, stiffness: 260 }}
          className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-[60] mx-auto max-w-md rounded-3xl border border-honey/30 bg-roast/95 p-5 shadow-2xl backdrop-blur-xl"
        >
          <button
            onClick={() => close(true)}
            aria-label="Maybe later"
            className="absolute top-3 right-3 rounded-full p-2 text-latte/60 hover:text-foam"
          >
            <X className="h-4 w-4" />
          </button>
          <p className="text-xs tracking-[0.3em] text-honey/80 uppercase">Order #{ready.ref}</p>
          <h2 className="mt-1.5 pr-8 font-display text-2xl text-foam">
            How was your food{ready.firstName ? `, ${ready.firstName}` : ""}?
          </h2>
          {ready.dishes && <p className="mt-1 line-clamp-1 text-sm text-latte/60">{ready.dishes}</p>}
          <div className="mt-4">
            <ReviewForm
              token={ready.token}
              firstName={ready.firstName}
              onDone={() => {
                forgetOrder(ready.token);
                setTimeout(() => setReady(null), 3500);
              }}
            />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
