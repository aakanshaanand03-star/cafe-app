import { cacheLife, cacheTag } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import demoData from "./demo-data.json";
import type { CafeData, ReviewSummary } from "./types";

const CAFE_SLUG = "brew-and-bloom";

const NO_REVIEWS: ReviewSummary = { average: null, count: 0, latest: [] };
/** The bundled demo cafe, used when Supabase isn't set up or can't be reached. */
const DEMO = { ...demoData, reviews: NO_REVIEWS } as CafeData;

/** Cache tag for everything getCafeData loads; the owner's admin page expires it after each save. */
export const CAFE_DATA_TAG = "cafe-data";

export const slugify = (name: string) =>
  name
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/**
 * Loads the cafe, menu and offers from Supabase.
 * Cached for a few minutes so the site stays fast; edits from the admin page expire the cache right away.
 * Falls back to the bundled demo data if Supabase is not configured or unreachable.
 */
export async function getCafeData(): Promise<CafeData> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CAFE_DATA_TAG);

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return DEMO;

  try {
    const supabase = createClient(url, key, {
      auth: { persistSession: false },
    });
    const { data: cafe, error } = await supabase.from("cafes").select("*").eq("slug", CAFE_SLUG).single();
    if (error || !cafe) throw error ?? new Error("Cafe not found");

    const [categories, items, offers, summary, latest] = await Promise.all([
      supabase
        .from("menu_categories")
        .select("id,name,emoji,description,image_url,sort_order")
        .eq("cafe_id", cafe.id)
        .order("sort_order"),
      supabase
        .from("menu_items")
        .select(
          "id,category_id,subcategory,name,description,price,image_url,is_veg,is_bestseller,is_available,sort_order",
        )
        .eq("cafe_id", cafe.id)
        .order("sort_order"),
      supabase
        .from("offers")
        .select(
          "id,title,description,badge,code,valid_until,discount_kind,discount_value,item_ids,item_label,days_of_week,starts_at,ends_at",
        )
        .eq("cafe_id", cafe.id)
        .order("created_at"),
      supabase.rpc("review_summary", { p_cafe_id: cafe.id }),
      supabase
        .from("reviews")
        .select("id,rating,comment,customer_name,created_at")
        .eq("cafe_id", cafe.id)
        .not("comment", "is", null)
        .order("created_at", { ascending: false })
        .limit(6),
    ]);
    if (categories.error || items.error || offers.error) throw categories.error ?? items.error ?? offers.error;

    // Reviews are a bonus: if they can't load, the rest of the site still shows.
    const totals = summary.data?.[0] as { average: number | string | null; total: number } | undefined;
    const reviews: ReviewSummary =
      totals && totals.total > 0
        ? { average: Number(totals.average), count: totals.total, latest: latest.data ?? [] }
        : NO_REVIEWS;

    return {
      cafe,
      reviews,
      categories: categories.data.map((c) => ({ ...c, slug: slugify(c.name) })),
      items: items.data.map((i) => ({ ...i, price: Number(i.price) })),
      offers: offers.data.map((o) => ({
        ...o,
        discount_value: o.discount_value == null ? null : Number(o.discount_value),
      })),
    };
  } catch (err) {
    console.error("Falling back to demo data:", err);
    return DEMO;
  }
}
