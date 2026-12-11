"use server";

import { updateTag } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import { CAFE_DATA_TAG } from "@/lib/data";

/**
 * Called by the admin page after a save, so the public site shows the change on the next visit
 * instead of after the few-minute cache. Only a signed-in cafe owner may trigger it.
 */
export async function publishChanges(accessToken: string): Promise<{ ok: boolean }> {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      auth: { persistSession: false },
      global: { headers: { Authorization: `Bearer ${accessToken}` } },
    },
  );
  // Row-level security only returns rows for the signed-in owner, so a bad or stranger's token gets nothing.
  const { data, error } = await supabase.from("cafe_owners").select("cafe_id").limit(1);
  if (error || !data?.length) return { ok: false };

  updateTag(CAFE_DATA_TAG);
  return { ok: true };
}
