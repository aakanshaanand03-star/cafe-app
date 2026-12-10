"use client";

import { useRef } from "react";
import dynamic from "next/dynamic";
import { motion, useMotionValueEvent, useScroll, useTransform } from "framer-motion";
import { ChevronDown, MapPin, Star } from "lucide-react";
import type { Cafe } from "@/lib/types";
import { OpenBadge } from "@/components/OpenBadge";

const HeroScene = dynamic(() => import("@/components/three/HeroScene"), { ssr: false });

const ease = [0.22, 1, 0.36, 1] as const;

export function Hero({ cafe }: { cafe: Cafe }) {
  const section = useRef<HTMLElement>(null);
  const scroll = useRef(0);
  const { scrollYProgress } = useScroll({ target: section, offset: ["start start", "end start"] });
  useMotionValueEvent(scrollYProgress, "change", (v) => (scroll.current = v));

  const textY = useTransform(scrollYProgress, [0, 1], [0, -140]);
  const textOpacity = useTransform(scrollYProgress, [0, 0.6], [1, 0]);
  const sceneOpacity = useTransform(scrollYProgress, [0.5, 1], [1, 0.25]);

  const [first, ...rest] = cafe.name.split(" ");

  return (
    <section ref={section} id="top" className="relative h-[100svh] min-h-[620px] overflow-hidden">
      <motion.div style={{ opacity: sceneOpacity }} className="absolute inset-0">
        <HeroScene scroll={scroll} />
      </motion.div>

      {/* Warm gradients keep the text readable over the 3D scene */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-espresso via-espresso/60 to-transparent md:bg-gradient-to-r md:from-espresso/90 md:via-espresso/30" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-espresso to-transparent" />

      <motion.div
        style={{ y: textY, opacity: textOpacity }}
        className="relative z-10 mx-auto flex h-full max-w-7xl flex-col justify-end px-6 pb-28 md:justify-center md:pb-0"
      >
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.3, ease }}
          className="mb-6 flex flex-wrap items-center gap-3"
        >
          <OpenBadge opensAt={cafe.opens_at} closesAt={cafe.closes_at} />
          <span className="inline-flex items-center gap-1.5 text-xs text-latte/80">
            <MapPin className="h-3.5 w-3.5" /> {cafe.city}
          </span>
        </motion.div>

        <h1 className="font-display text-[clamp(3.4rem,10vw,8.5rem)] leading-[0.9] font-semibold tracking-tight text-foam">
          {[first, rest.join(" ")].map((word, w) => (
            <span key={w} className="block overflow-hidden pb-2">
              <motion.span
                className={`inline-block ${w === 1 ? "italic text-honey" : ""}`}
                initial={{ y: "110%", rotate: 4 }}
                animate={{ y: 0, rotate: 0 }}
                transition={{ duration: 1.1, delay: 0.45 + w * 0.15, ease }}
              >
                {word}
              </motion.span>
            </span>
          ))}
        </h1>

        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.9, ease }}
          className="mt-6 max-w-md text-lg text-latte/90 text-balance md:text-xl"
        >
          {cafe.tagline}
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 1.05, ease }}
          className="mt-9 flex flex-wrap items-center gap-4"
        >
          <a
            href="#menu"
            className="group relative overflow-hidden rounded-full bg-honey px-7 py-3.5 font-medium text-espresso shadow-[0_10px_40px_-10px_rgba(230,173,92,0.7)] transition-transform hover:scale-[1.03]"
          >
            <span className="relative z-10">Explore the menu</span>
            <span className="absolute inset-0 -translate-x-full bg-foam/40 transition-transform duration-500 group-hover:translate-x-0" />
          </a>
          <a href="#offers" className="rounded-full border border-latte/30 px-7 py-3.5 font-medium text-cream backdrop-blur transition-colors hover:border-honey hover:text-honey">
            Today&apos;s offers
          </a>
          {cafe.rating && (
            <span className="flex items-center gap-1.5 text-sm text-latte/80">
              <Star className="h-4 w-4 fill-honey text-honey" />
              <strong className="text-cream">{cafe.rating}</strong> on Google
            </span>
          )}
        </motion.div>
      </motion.div>

      <motion.a
        href="#story"
        aria-label="Scroll down"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.6 }}
        className="absolute bottom-6 left-1/2 z-10 flex -translate-x-1/2 flex-col items-center gap-1 text-[11px] tracking-[0.3em] text-latte/70 uppercase"
      >
        Scroll
        <motion.span animate={{ y: [0, 6, 0] }} transition={{ repeat: Infinity, duration: 1.8 }}>
          <ChevronDown className="h-4 w-4" />
        </motion.span>
      </motion.a>
    </section>
  );
}
