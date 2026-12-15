"use server";

import { updateTag } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import { CAFE_DATA_TAG } from "@/lib/data";
import { isReviewToken } from "@/lib/reviews";

/**
 * Saves a customer's star rating. The database only accepts it for a completed order, once, with the
 * order's private review token. Then the website's rating is refreshed so the new average shows.
 */
export async function submitReview(
  token: string,
  rating: number,
  comment: string,
): Promise<{ ok: true } | { ok: false; reason: string }> {
  if (!isReviewToken(token)) return { ok: false, reason: "This review link is not valid." };
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return { ok: false, reason: "Choose 1 to 5 stars." };
  if (typeof comment !== "string" || comment.length > 500) {
    return { ok: false, reason: "Please keep the comment under 500 characters." };
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      auth: { persistSession: false },
    },
  );
  const { error } = await supabase.rpc("submit_review", {
    p_token: token,
    p_rating: rating,
    p_comment: comment.trim() || null,
  });
  if (error) {
    // The database's own messages for these cases are written for customers.
    const friendly = error.code === "22023" || error.code === "23505";
    return { ok: false, reason: friendly ? error.message : "Couldn't save your rating. Please try again." };
  }
  updateTag(CAFE_DATA_TAG);
  return { ok: true };
}
