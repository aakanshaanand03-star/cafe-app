"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, RotateCcw } from "lucide-react";
import { useCart } from "@/lib/cart";
import { whatsappOrderLink } from "@/lib/whatsapp";
import { WhatsAppIcon } from "@/components/CartDrawer";

export type Showcase = {
  /** Menu item id, so the cart and WhatsApp order use the real menu entry. */
  itemId: string;
  /** Photo shown in the cart. */
  image: string;
  /** Video path without extension; a .webm and an .mp4 version must exist. */
  video: string;
  /** First frame (shown before playing). */
  poster: string;
  title: string;
  accent: string;
  description: string;
  price: number;
  isVeg: boolean;
};

type Stage = "intro" | "playing" | "done";
const ease = [0.22, 1, 0.36, 1] as const;
/** The dish assembles faster than the raw video for a snappier feel. */
const PLAYBACK_SPEED = 1.7;

type Props = {
  dish: Showcase;
  index: number;
  id?: string;
  /** Shown full-screen first; the dish starts building once it has flashed. */
  intro?: ReactNode;
  introDuration?: number;
};

/**
 * A realistic food video that plays by itself (not tied to scrolling):
 * the first section plays right after the intro, later ones when scrolled into view.
 * Once the dish has assembled, its name, price and order buttons appear.
 */
export function DishShowcase({ dish, index, id, intro, introDuration = 2200 }: Props) {
  const section = useRef<HTMLElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [stage, setStage] = useState<Stage>(intro ? "intro" : "playing");
  const cart = useCart();
  const inCart = cart.items.find((i) => i.id === dish.itemId)?.qty ?? 0;
  const name = `${dish.title} ${dish.accent}`;

  const play = useCallback(() => {
    const v = video.current;
    if (!v) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      v.currentTime = v.duration || 8;
      setStage("done");
      return;
    }
    v.currentTime = 0;
    v.playbackRate = PLAYBACK_SPEED;
    setStage("playing");
    // If the browser blocks autoplay, jump straight to the finished dish.
    v.play().catch(() => {
      v.currentTime = v.duration || 8;
      setStage("done");
    });
  }, []);

  // Hero: flash the intro, then build the dish.
  useEffect(() => {
    if (!intro) return;
    const t = setTimeout(play, introDuration);
    return () => clearTimeout(t);
  }, [intro, introDuration, play]);

  // Later sections: build the dish the first time it comes into view.
  useEffect(() => {
    if (intro || !section.current) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          play();
          io.disconnect();
        }
      },
      { threshold: 0.55 },
    );
    io.observe(section.current);
    return () => io.disconnect();
  }, [intro, play]);

  const showVideo = stage !== "intro";

  return (
    <section ref={section} id={id} className="relative h-[100svh] min-h-[600px] overflow-hidden bg-black">
      {/* The dish, on pure black so it melts into the page */}
      <motion.div
        initial={false}
        animate={{ opacity: showVideo ? 1 : 0, scale: showVideo ? 1 : 1.04 }}
        transition={{ duration: 1, ease }}
        className="absolute top-[38%] left-1/2 w-[165vw] -translate-x-1/2 -translate-y-1/2 md:top-[56%] md:w-[min(72vw,calc(66svh*16/9))]"
      >
        <video
          ref={video}
          poster={dish.poster}
          muted
          playsInline
          preload="auto"
          onEnded={() => setStage("done")}
          className="aspect-video w-full"
        >
          <source src={`${dish.video}.webm`} type="video/webm" />
          <source src={`${dish.video}.mp4`} type="video/mp4" />
        </video>
      </motion.div>
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_50%,rgba(0,0,0,0.9)_100%)]" />

      {/* Intro: the cafe name flashes first, alone on screen */}
      <AnimatePresence>
        {stage === "intro" && intro && (
          <motion.div
            key="intro"
            exit={{ opacity: 0, y: -40, filter: "blur(8px)" }}
            transition={{ duration: 0.8, ease }}
            className="absolute inset-0 z-10 grid place-items-center px-6 text-center"
          >
            {intro}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Dish details arrive once it has fully assembled */}
      <AnimatePresence>
        {stage === "done" && (
          <motion.div
            key="details"
            initial="hidden"
            animate="show"
            exit="hidden"
            variants={{ show: { transition: { staggerChildren: 0.1 } } }}
            className="absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-black via-black/85 to-transparent px-6 pt-24 pb-12 md:inset-x-auto md:top-1/2 md:bottom-auto md:left-[max(1.5rem,calc((100vw-80rem)/2+1.5rem))] md:max-w-sm md:-translate-y-1/2 md:bg-none md:p-0"
          >
            {[
              <span key="eyebrow" className="text-xs tracking-[0.35em] text-honey/80 uppercase">
                {String(index + 1).padStart(2, "0")} · Signature
              </span>,
              <h2 key="title" className="mt-3 font-display text-5xl leading-[0.95] font-semibold text-foam md:text-6xl">
                {dish.title} <span className="block text-honey italic">{dish.accent}</span>
              </h2>,
              <p key="desc" className="mt-4 text-sm leading-relaxed text-latte/80 md:text-base">
                {dish.description}
              </p>,
              <div key="price" className="mt-5 flex items-center gap-4">
                <span className="font-display text-3xl text-foam">₹{dish.price}</span>
                <span
                  className={`grid h-5 w-5 place-items-center rounded-sm border-2 ${dish.isVeg ? "border-veg" : "border-nonveg"}`}
                  title={dish.isVeg ? "Vegetarian" : "Non-vegetarian"}
                >
                  <span className={`h-2 w-2 rounded-full ${dish.isVeg ? "bg-veg" : "bg-nonveg"}`} />
                </span>
              </div>,
              <div key="cta" className="mt-6 flex flex-wrap gap-3">
                <button
                  onClick={() => cart.add({ id: dish.itemId, name, price: dish.price, isVeg: dish.isVeg, image: dish.image })}
                  className="flex items-center gap-2 rounded-full bg-honey px-6 py-3 text-sm font-medium text-espresso transition-transform hover:scale-105 active:scale-95"
                >
                  {inCart > 0 && <Check className="h-4 w-4" />}
                  {inCart > 0 ? `In cart (${inCart}) · Add more` : "Add to my cart"}
                </button>
                <a
                  href={whatsappOrderLink(cart.cafe.phone, cart.cafe.name, [{ name, price: dish.price, qty: 1 }])}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 rounded-full border border-latte/30 px-6 py-3 text-sm text-cream transition-colors hover:border-[#25D366] hover:text-[#25D366]"
                >
                  <WhatsAppIcon className="h-4 w-4" /> Order now
                </a>
                <button
                  onClick={play}
                  aria-label="Replay animation"
                  className="grid h-11 w-11 place-items-center rounded-full border border-latte/20 text-latte/70 transition-colors hover:border-honey hover:text-honey"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              </div>,
            ].map((el, i) => (
              <motion.div
                key={i}
                variants={{ hidden: { opacity: 0, x: -30 }, show: { opacity: 1, x: 0, transition: { duration: 0.7, ease } } }}
              >
                {el}
              </motion.div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
