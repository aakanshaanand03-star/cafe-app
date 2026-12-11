import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;

/**
 * One Supabase client for the owner's browser, signed in with their email and password.
 * Row-level security in the database decides what they may change: only their own cafe.
 */
export function getBrowserSupabase() {
  client ??= createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: true, autoRefreshToken: true, storageKey: "brew-bloom-owner" },
  });
  return client;
}

let publicClient: SupabaseClient | null = null;

/** A signed-out client for customers, used to log their WhatsApp order for the owner. Never stores a session. */
export function getPublicSupabase() {
  publicClient ??= createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      auth: { persistSession: false, autoRefreshToken: false },
    },
  );
  return publicClient;
}
