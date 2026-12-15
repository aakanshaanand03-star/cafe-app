import "server-only";

/**
 * Settings for sending WhatsApp messages automatically through Meta's Cloud API, read from the
 * server's environment. Returns null until the token and the number's ID are both set in Vercel.
 *   WHATSAPP_TOKEN            the access token from Meta (secret: set it only in Vercel)
 *   WHATSAPP_PHONE_NUMBER_ID  the "Phone number ID" shown in Meta's WhatsApp API Setup page
 *   WHATSAPP_API_VERSION      optional, the Graph API version
 *   WHATSAPP_API_BASE         optional, only for local testing against a pretend server
 */
export function whatsAppApiConfig() {
  const token = process.env.WHATSAPP_TOKEN?.trim();
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
  if (!token || !phoneNumberId || !/^\d+$/.test(phoneNumberId)) return null;
  return {
    token,
    phoneNumberId,
    version: process.env.WHATSAPP_API_VERSION?.trim() || "v23.0",
    base: (process.env.WHATSAPP_API_BASE?.trim() || "https://graph.facebook.com").replace(/\/$/, ""),
  };
}
