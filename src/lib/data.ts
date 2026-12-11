import { cacheLife, cacheTag } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import demoData from "./demo-data.json";
import type { CafeData } from "./types";

const CAFE_SLUG = "brew-and-bloom";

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
  if (!url || !key) return demoData as CafeData;

  try {
    const supabase = createClient(url, key, {
      auth: { persistSession: false },
    });
    const { data: cafe, error } = await supabase.from("cafes").select("*").eq("slug", CAFE_SLUG).single();
    if (error || !cafe) throw error ?? new Error("Cafe not found");

    const [categories, items, offers] = await Promise.all([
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
    ]);
    if (categories.error || items.error || offers.error) throw categories.error ?? items.error ?? offers.error;

    return {
      cafe,
      categories: categories.data.map((c) => ({ ...c, slug: slugify(c.name) })),
      items: items.data.map((i) => ({ ...i, price: Number(i.price) })),
      offers: offers.data.map((o) => ({
        ...o,
        discount_value: o.discount_value == null ? null : Number(o.discount_value),
      })),
    };
  } catch (err) {
    console.error("Falling back to demo data:", err);
    return demoData as CafeData;
  }
}
