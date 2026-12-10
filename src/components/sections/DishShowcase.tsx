"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { RotateCcw } from "lucide-react";
import type { Showcase } from "@/lib/showcases";
import { OrderButtons } from "@/components/OrderButtons";

export type { Showcase };

type Stage = "intro" | "idle" | "playing" | "done";
const ease = [0.22, 1, 0.36, 1] as const;
/** The dish assembles faster than the raw video for a snappier feel. */
const PLAYBACK_SPEED = 1.7;
/** How long the photo reveal takes for dishes without a video. */
const REVEAL_MS = 2300;

type Props = {
  dish: Showcase;
  id?: string;
  /** Shown full-screen first; the dish starts building once it has flashed. */
  intro?: ReactNode;
  introDuration?: number;
  /** Extra overlay, e.g. the slide arrows and dots. */
  children?: ReactNode;
};

/**
 * A dish that assembles by itself as soon as it is shown (not tied to scrolling).
 * Once it is ready, its name, price and order buttons appear.
 */
export function DishShowcase({ dish, id, intro, introDuration = 2200, children }: Props) {
  const video = useRef<HTMLVideoElement>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const [stage, setStage] = useState<Stage>(intro ? "intro" : "idle");
  const isVideo = dish.media.kind === "video";

  const clearTimers = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }, []);

  const play = useCallback(() => {
    clearTimers();
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const v = video.current;

    if (isVideo && v) {
      if (reduced) {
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
      return;
    }

    if (reduced) {
      setStage("done");
      return;
    }
    setStage("idle");
    timers.current.push(setTimeout(() => setStage("playing"), 60));
    timers.current.push(setTimeout(() => setStage("done"), REVEAL_MS));
  }, [isVideo, clearTimers]);

  // Flash the intro first (if any), then build the dish.
  useEffect(() => {
    const t = setTimeout(play, intro ? introDuration : 250);
    return () => {
      clearTimeout(t);
      clearTimers();
    };
  }, [intro, introDuration, play, clearTimers]);

  const visible = stage === "playing" || stage === "done";

  return (
    <section id={id} className="relative h-[100svh] min-h-[600px] overflow-hidden bg-black">
      {/* The dish, on pure black so it melts into the page */}
      <motion.div
        initial={false}
        animate={{
          opacity: stage === "intro" ? 0 : 1,
          scale: stage === "intro" ? 1.04 : 1,
        }}
        transition={{ duration: 1, ease }}
        className={`feather absolute top-[38%] left-1/2 ${dish.phoneSize === "large" ? "w-[165vw]" : "w-[108vw]"} -translate-x-1/2 -translate-y-1/2 md:top-[54%] md:left-[61%] md:w-[min(68vw,calc(66svh*16/9))]`}
      >
        {dish.media.kind === "video" ? (
          <video
            ref={video}
            poster={dish.media.poster}
            muted
            playsInline
            preload="auto"
            onEnded={() => setStage("done")}
            className="aspect-video w-full"
          >
            <source src={`${dish.media.src}.webm`} type="video/webm" />
            <source src={`${dish.media.src}.mp4`} type="video/mp4" />
          </video>
        ) : (
          <div className="relative aspect-video w-full overflow-hidden">
            <motion.div
              initial={false}
              animate={
                visible
                  ? { opacity: 1, scale: 1, filter: "blur(0px) brightness(1)" }
                  : {
                      opacity: 0,
                      scale: 1.25,
                      filter: "blur(16px) brightness(0.25)",
                    }
              }
              transition={{
                duration: visible ? REVEAL_MS / 1000 - 0.2 : 0,
                ease,
              }}
              className="absolute inset-0"
            >
              <Image
                src={dish.media.src}
                alt={dish.name}
                fill
                priority
                sizes="(min-width: 768px) 72vw, 165vw"
                className="object-cover"
              />
            </motion.div>
            {/* A warm light sweeping across while the dish is revealed */}
            {stage === "playing" && (
              <motion.div
                initial={{ x: "-120%" }}
                animate={{ x: "120%" }}
                transition={{ duration: REVEAL_MS / 1000, ease: "easeInOut" }}
                className="pointer-events-none absolute inset-0 bg-[linear-gradient(100deg,transparent_30%,rgba(230,173,92,0.28)_50%,transparent_70%)] mix-blend-screen"
              />
            )}
          </div>
        )}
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
            className="absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-black via-black/85 to-transparent px-6 pt-24 pb-10 md:inset-x-auto md:top-1/2 md:bottom-auto md:left-[max(1.5rem,calc((100vw-80rem)/2+1.5rem))] md:max-w-sm md:-translate-y-1/2 md:bg-none md:p-0"
          >
            {[
              <span key="eyebrow" className="text-xs tracking-[0.35em] text-honey/80 uppercase">
                {dish.eyebrow}
              </span>,
              <h2 key="title" className="mt-3 font-display text-5xl leading-[0.95] font-semibold text-foam md:text-6xl">
                {dish.title} {dish.accent && <span className="block text-honey italic">{dish.accent}</span>}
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
                <OrderButtons
                  dish={{
                    id: dish.itemId,
                    name: dish.name,
                    price: dish.price,
                    isVeg: dish.isVeg,
                    image: dish.image,
                  }}
                />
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
                variants={{
                  hidden: { opacity: 0, x: -30 },
                  show: {
                    opacity: 1,
                    x: 0,
                    transition: { duration: 0.7, ease },
                  },
                }}
              >
                {el}
              </motion.div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {children}
    </section>
  );
}
