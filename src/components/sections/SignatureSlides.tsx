"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { AnimatePresence, motion, type PanInfo } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Showcase } from "@/lib/showcases";
import { DishShowcase } from "./DishShowcase";

const ease = [0.22, 1, 0.36, 1] as const;

/**
 * The home page's signature dishes, one per slide.
 * Customers swipe (or use the arrows / dots / keyboard) to move between them,
 * and each dish assembles itself when its slide comes in.
 */
export function SignatureSlides({
  dishes,
  intro,
  introDuration = 2600,
}: {
  dishes: Showcase[];
  intro?: ReactNode;
  introDuration?: number;
}) {
  const [[index, direction], setSlide] = useState<[number, number]>([0, 0]);
  const [moved, setMoved] = useState(false);
  const count = dishes.length;

  const go = useCallback(
    (to: number) => {
      setMoved(true);
      setSlide(([current]) => {
        const next = (to + count) % count;
        return next === current ? [current, 0] : [next, to > current ? 1 : -1];
      });
    },
    [count],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && e.target.closest("input, textarea, [role=dialog]")) return;
      if (e.key === "ArrowRight") go(index + 1);
      if (e.key === "ArrowLeft") go(index - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, index]);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.x < -70 || info.velocity.x < -500) go(index + 1);
    else if (info.offset.x > 70 || info.velocity.x > 500) go(index - 1);
  };

  if (count === 0) return null;
  const dish = dishes[index];
  // The cafe name only flashes once, on the very first slide.
  const showIntro = !moved && index === 0 ? intro : undefined;
  const label = (d: Showcase) => d.accent || d.title;

  const controls = (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{
        delay: showIntro ? introDuration / 1000 + 0.4 : 0.3,
        duration: 0.8,
      }}
      className="pointer-events-none absolute inset-0 z-20"
    >
      {/* Dots with dish names */}
      <div className="pointer-events-auto absolute top-[6.75rem] left-1/2 flex -translate-x-1/2 gap-2 md:top-auto md:bottom-10">
        {dishes.map((d, i) => (
          <button
            key={d.itemId}
            onClick={() => go(i)}
            aria-label={`Show ${d.name}`}
            aria-current={i === index}
            className={`rounded-full border px-3 py-1 text-[11px] tracking-[0.2em] uppercase transition-colors ${
              i === index ? "border-honey bg-honey/15 text-honey" : "border-latte/20 text-latte/60 hover:text-latte"
            }`}
          >
            {label(d)}
          </button>
        ))}
      </div>

      {/* Arrows: at the sides on phones, bottom-right on larger screens */}
      <button
        onClick={() => go(index - 1)}
        aria-label="Previous dish"
        className="pointer-events-auto absolute top-[38%] left-3 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full border border-latte/20 bg-black/40 text-latte backdrop-blur transition-colors hover:border-honey hover:text-honey md:top-auto md:right-28 md:bottom-9 md:left-auto md:h-12 md:w-12 md:translate-y-0"
      >
        <ChevronLeft className="h-5 w-5" />
      </button>
      <button
        onClick={() => go(index + 1)}
        aria-label="Next dish"
        className="pointer-events-auto absolute top-[38%] right-3 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full border border-latte/20 bg-black/40 text-latte backdrop-blur transition-colors hover:border-honey hover:text-honey md:top-auto md:right-12 md:bottom-9 md:h-12 md:w-12 md:translate-y-0"
      >
        <ChevronRight className="h-5 w-5" />
      </button>
      <span className="absolute right-12 bottom-24 hidden font-display text-sm text-latte/50 md:block">
        <span className="text-2xl text-foam">{String(index + 1).padStart(2, "0")}</span> /{" "}
        {String(count).padStart(2, "0")}
      </span>
    </motion.div>
  );

  return (
    <div id="top" className="relative h-[100svh] min-h-[600px] overflow-hidden bg-black">
      <AnimatePresence initial={false} custom={direction}>
        <motion.div
          key={index}
          custom={direction}
          variants={{
            enter: (d: number) => ({
              x: d === 0 ? 0 : `${d * 100}%`,
              opacity: d === 0 ? 0 : 1,
            }),
            center: { x: 0, opacity: 1 },
            exit: (d: number) => ({
              x: d === 0 ? 0 : `${d * -100}%`,
              opacity: d === 0 ? 0 : 1,
            }),
          }}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ duration: 0.75, ease }}
          drag="x"
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.25}
          onDragEnd={onDragEnd}
          className="absolute inset-0"
        >
          <DishShowcase dish={dish} intro={showIntro} introDuration={introDuration} />
        </motion.div>
      </AnimatePresence>
      {controls}
    </div>
  );
}
