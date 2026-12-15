"use server";

import { updateTag } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import { CAFE_DATA_TAG } from "@/lib/data";
import { whatsAppApiConfig } from "@/lib/whatsapp-api";

/** A database client that acts as the signed-in owner, so row-level security limits it to their own cafe. */
function ownerClient(accessToken: string) {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: false },
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
  });
}

/**
 * Called by the admin page after a save, so the public site shows the change on the next visit
 * instead of after the few-minute cache. Only a signed-in cafe owner may trigger it.
 */
export async function publishChanges(accessToken: string): Promise<{ ok: boolean }> {
  // Row-level security only returns rows for the signed-in owner, so a bad or stranger's token gets nothing.
  const { data, error } = await ownerClient(accessToken).from("cafe_owners").select("cafe_id").limit(1);
  if (error || !data?.length) return { ok: false };

  updateTag(CAFE_DATA_TAG);
  return { ok: true };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Meta's error codes, in words the owner can act on. */
function explain(code: number | undefined, message: string | undefined): string {
  switch (code) {
    case 131030:
      return "This number isn't on your test number's list. Add it in Meta (WhatsApp → API Setup → To), up to 5 numbers.";
    case 131047:
      return "The customer hasn't messaged your WhatsApp number in the last 24 hours, so WhatsApp won't allow a free message.";
    case 190:
      return "The WhatsApp access token has expired. Make a new one in Meta and update WHATSAPP_TOKEN in Vercel.";
    case 131026:
      return "This number can't receive WhatsApp messages.";
    case 130429:
    case 131056:
      return "Too many messages too quickly. Wait a minute and try again.";
    default:
      return message ? `WhatsApp said: ${message}` : "WhatsApp didn't accept the message.";
  }
}

/**
 * Sends a text to an order's customer from the cafe's WhatsApp Business number (Meta's Cloud API).
 * The number comes from the order itself, read as the signed-in owner: so only the owner can send,
 * and only to people who ordered from their cafe.
 */
export async function sendWhatsApp(
  accessToken: string,
  orderId: string,
  text: string,
): Promise<{ ok: true } | { ok: false; reason: string }> {
  const config = whatsAppApiConfig();
  if (!config) return { ok: false, reason: "Automatic WhatsApp isn't set up." };
  if (typeof orderId !== "string" || !UUID.test(orderId)) return { ok: false, reason: "Unknown order." };
  if (typeof text !== "string" || !text.trim() || text.length > 4000) return { ok: false, reason: "Empty message." };

  const { data: order, error } = await ownerClient(accessToken)
    .from("orders")
    .select("customer_phone")
    .eq("id", orderId)
    .maybeSingle();
  if (error || !order) return { ok: false, reason: "Please sign in again." };
  if (!/^[6-9]\d{9}$/.test(order.customer_phone)) return { ok: false, reason: "This order has no valid number." };

  try {
    const res = await fetch(`${config.base}/${config.version}/${config.phoneNumberId}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${config.token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to: `91${order.customer_phone}`,
        type: "text",
        text: { preview_url: false, body: text },
      }),
      signal: AbortSignal.timeout(10_000),
      cache: "no-store",
    });
    const body = (await res.json().catch(() => null)) as {
      messages?: { id: string }[];
      error?: { code?: number; message?: string };
    } | null;
    if (res.ok && body?.messages?.length) return { ok: true };
    return { ok: false, reason: explain(body?.error?.code, body?.error?.message) };
  } catch {
    return { ok: false, reason: "Couldn't reach WhatsApp. Check the internet and try again." };
  }
}
