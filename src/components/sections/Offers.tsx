"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Check, Copy, Ticket } from "lucide-react";
import type { Offer } from "@/lib/types";
import { whatsappLink } from "@/lib/whatsapp";
import { WhatsAppIcon } from "@/components/CartDrawer";
import { useCart } from "@/lib/cart";

const formatDate = (d: string) =>
  new Date(`${d}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

/** Today's offers as tear-off coupons: copy the code, or claim it on WhatsApp. */
export function Offers({ offers }: { offers: Offer[] }) {
  const { cafe } = useCart();
  const [copied, setCopied] = useState<string | null>(null);

  const copy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(code);
      setTimeout(() => setCopied((c) => (c === code ? null : c)), 1800);
    } catch {
      // Clipboard can be blocked; the code is still visible to type in.
    }
  };

  return (
    <ul className="grid gap-5 md:grid-cols-3">
      {offers.map((o, i) => (
        <motion.li
          key={o.id}
          initial={{ opacity: 0, y: 50, rotate: i % 2 ? 2 : -2 }}
          whileInView={{ opacity: 1, y: 0, rotate: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.8, delay: i * 0.12, ease: [0.22, 1, 0.36, 1] }}
          whileHover={{ y: -6 }}
          className="relative flex flex-col overflow-hidden rounded-3xl border border-honey/20 bg-gradient-to-br from-cocoa/60 via-roast to-black p-7"
        >
          <div className="pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full bg-honey/10 blur-3xl" />
          {o.badge && (
            <span className="font-display text-5xl font-semibold text-honey italic md:text-6xl">{o.badge}</span>
          )}
          <h3 className="mt-4 font-display text-2xl text-foam">{o.title}</h3>
          {o.description && <p className="mt-2 flex-1 text-sm leading-relaxed text-latte/75">{o.description}</p>}

          {/* Tear-off line */}
          <div className="relative -mx-7 my-6 border-t border-dashed border-latte/20">
            <span className="absolute -top-3 -left-3 h-6 w-6 rounded-full bg-black" />
            <span className="absolute -top-3 -right-3 h-6 w-6 rounded-full bg-black" />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {o.code && (
              <button
                onClick={() => copy(o.code!)}
                aria-label={`Copy code ${o.code}`}
                className="flex items-center gap-2 rounded-full border border-dashed border-honey/50 px-4 py-2 font-mono text-sm tracking-widest text-honey transition-colors hover:bg-honey/10"
              >
                {copied === o.code ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {copied === o.code ? "Copied!" : o.code}
              </button>
            )}
            <a
              href={whatsappLink(
                cafe.phone,
                `Hi ${cafe.name}! I'd like to use the "${o.title}" offer${o.code ? ` (code ${o.code})` : ""}.`,
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 rounded-full bg-honey px-4 py-2 text-sm font-medium text-espresso transition-transform hover:scale-105"
            >
              <WhatsAppIcon className="h-4 w-4" /> Claim
            </a>
          </div>
          {o.valid_until && (
            <p className="mt-4 flex items-center gap-1.5 text-xs text-latte/50">
              <Ticket className="h-3.5 w-3.5" /> Valid till {formatDate(o.valid_until)}
            </p>
          )}
        </motion.li>
      ))}
    </ul>
  );
}
