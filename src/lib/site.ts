/**
 * The cafe's public web address, e.g. https://brewandbloom.in. Table QR codes use it, so printed
 * codes keep working whichever link the owner opened the dashboard on. Set NEXT_PUBLIC_SITE_URL in Vercel.
 */
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") || null;
