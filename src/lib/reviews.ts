/**
 * Orders placed on this phone that can be rated once complete, remembered in localStorage.
 * Each has the order's private review token (from log_order), so only this customer can rate it.
 */
export type SavedOrder = { token: string; ref: string; at: number; snoozeUntil?: number };

const KEY = "cafe-reviews-v1";
const KEEP_DAYS = 14;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const isReviewToken = (t: unknown): t is string => typeof t === "string" && UUID.test(t);

function read(): SavedOrder[] {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    if (!Array.isArray(list)) return [];
    const cutoff = Date.now() - KEEP_DAYS * 86_400_000;
    return list.filter((o): o is SavedOrder => isReviewToken(o?.token) && typeof o.at === "number" && o.at > cutoff);
  } catch {
    return [];
  }
}

const write = (list: SavedOrder[]) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(list.slice(0, 8)));
  } catch {
    // Private browsing or storage full: the WhatsApp review link still works.
  }
};

export const rememberOrder = (token: string, ref: string) =>
  isReviewToken(token) && write([{ token, ref, at: Date.now() }, ...read().filter((o) => o.token !== token)]);

/** Orders to check, newest first, skipping ones the customer said "later" to. */
export const ordersToRate = () => read().filter((o) => !o.snoozeUntil || o.snoozeUntil < Date.now());

export const forgetOrder = (token: string) => write(read().filter((o) => o.token !== token));

export const snoozeOrder = (token: string, hours = 12) =>
  write(read().map((o) => (o.token === token ? { ...o, snoozeUntil: Date.now() + hours * 3_600_000 } : o)));
