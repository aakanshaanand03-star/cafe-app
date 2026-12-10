"use client";

import { motion } from "framer-motion";

const ease = [0.22, 1, 0.36, 1] as const;

/** The cafe name flashing in letter by letter with a warm glow. */
export function CafeIntro({ name, city, tagline }: { name: string; city: string | null; tagline: string | null }) {
  const [first, second] = name.split(" & ");
  const letters = (word: string, offset: number, accent = false) =>
    word.split("").map((ch, i) => (
      <motion.span
        key={`${offset}-${i}`}
        className={`inline-block ${accent ? "text-honey italic" : ""}`}
        initial={{ opacity: 0, y: 30, filter: "blur(12px)" }}
        animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
        transition={{ duration: 0.7, delay: 0.15 + (offset + i) * 0.05, ease }}
      >
        {ch === " " ? " " : ch}
      </motion.span>
    ));

  return (
    <div>
      <motion.p
        initial={{ opacity: 0, letterSpacing: "0.8em" }}
        animate={{ opacity: 1, letterSpacing: "0.4em" }}
        transition={{ duration: 1.2, ease }}
        className="text-xs text-honey/80 uppercase"
      >
        {city} · Est. 2024
      </motion.p>
      <motion.h1
        animate={{ textShadow: ["0 0 0px rgba(230,173,92,0)", "0 0 40px rgba(230,173,92,0.55)", "0 0 12px rgba(230,173,92,0.15)"] }}
        transition={{ duration: 1.6, delay: 0.9 }}
        className="mt-4 font-display text-[clamp(2.2rem,10vw,9rem)] leading-none font-semibold whitespace-nowrap text-foam"
      >
        {letters(first, 0)}
        {second && (
          <>
            {letters(" & ", first.length, true)}
            {letters(second, first.length + 3, true)}
          </>
        )}
      </motion.h1>
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1, delay: 1.2 }}
        className="mt-5 font-display text-lg text-latte/85 italic md:text-2xl"
      >
        {tagline}
      </motion.p>
    </div>
  );
}
