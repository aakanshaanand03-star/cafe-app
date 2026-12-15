/**
 * The cafe's public web address, e.g. https://brewandbloom.in. Table QR codes use it, so printed
 * codes keep working whichever link the owner opened the dashboard on. Set NEXT_PUBLIC_SITE_URL in Vercel.
 */
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") || null;

/** The address search engines should treat as the site's home (falls back to the Vercel link). */
export const CANONICAL_URL = SITE_URL ?? "https://brewandbloom-bhopal.vercel.app";

/** The neighbourhood in an address, e.g. "Patel Nagar" from "Prabhatam Plaza, 3rd Floor, Patel Nagar, Bhopal". */
export const areaOf = (address: string | null) =>
  (address ?? "")
    .split(",")
    .map((p) => p.trim())
    .find((p) => /nagar|colony|road|market|chowk|square|sector|area|vihar|puram|ganj/i.test(p)) ?? null;
