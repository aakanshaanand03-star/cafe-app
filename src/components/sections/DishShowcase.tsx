"use client";

import type { ReactNode } from "react";
import { motion, useTransform, type MotionValue } from "framer-motion";
import { ScrollSequence } from "@/components/ScrollSequence";

export type Showcase = {
  sequence: string;
  frameCount: number;
  eyebrow: string;
  title: string;
  accent: string;
  description: string;
  price: number;
  isVeg: boolean;
};

function Overlay({ dish, progress, index, intro }: { dish: Showcase; progress: MotionValue<number>; index: number; intro?: ReactNode }) {
  // The intro line is visible while the food assembles; the dish details arrive once it has landed.
  const introOpacity = useTransform(progress, intro ? [0, 0.3, 0.42] : [0, 0.08, 0.35, 0.45], intro ? [1, 1, 0] : [0, 1, 1, 0]);
  const introY = useTransform(progress, [0, 0.45], [20, -30]);
  const detailOpacity = useTransform(progress, [0.55, 0.68, 0.95, 1], [0, 1, 1, 0.9]);
  const detailX = useTransform(progress, [0.55, 0.7], [-40, 0]);

  return (
    <div className="pointer-events-none absolute inset-0 mx-auto max-w-7xl px-6">
      {intro ? (
        <motion.div style={{ opacity: introOpacity, y: introY }} className="absolute inset-x-6 top-24 text-center md:top-20">
          {intro}
        </motion.div>
      ) : (
        <motion.p
          style={{ opacity: introOpacity, y: introY }}
          className="absolute inset-x-6 top-28 text-center font-display text-2xl text-latte/80 italic md:top-32 md:text-3xl"
        >
          {dish.eyebrow}
        </motion.p>
      )}

      <motion.div
        style={{ opacity: detailOpacity, x: detailX }}
        className="pointer-events-auto absolute inset-x-0 bottom-0 bg-gradient-to-t from-black via-black/85 to-transparent px-6 pt-24 pb-12 md:inset-x-auto md:top-1/2 md:bottom-auto md:left-6 md:max-w-sm md:-translate-y-1/2 md:bg-none md:p-0"
      >
        <span className="text-xs tracking-[0.35em] text-honey/80 uppercase">
          {String(index + 1).padStart(2, "0")} · Signature
        </span>
        <h2 className="mt-3 font-display text-5xl leading-[0.95] font-semibold text-foam md:text-6xl">
          {dish.title} <span className="block text-honey italic">{dish.accent}</span>
        </h2>
        <p className="mt-4 text-sm leading-relaxed text-latte/80 md:text-base">{dish.description}</p>
        <div className="mt-5 flex items-center gap-4">
          <span className="font-display text-3xl text-foam">₹{dish.price}</span>
          <span
            className={`grid h-5 w-5 place-items-center rounded-sm border-2 ${dish.isVeg ? "border-veg" : "border-nonveg"}`}
            title={dish.isVeg ? "Vegetarian" : "Non-vegetarian"}
          >
            <span className={`h-2 w-2 rounded-full ${dish.isVeg ? "bg-veg" : "bg-nonveg"}`} />
          </span>
        </div>
        <div className="mt-6 flex gap-3">
          <a href="#menu" className="rounded-full bg-honey px-6 py-3 text-sm font-medium text-espresso transition-transform hover:scale-105">
            Add to my order
          </a>
          <a href="#menu" className="rounded-full border border-latte/30 px-6 py-3 text-sm text-cream transition-colors hover:border-honey hover:text-honey">
            Full menu
          </a>
        </div>
      </motion.div>
    </div>
  );
}

export function DishShowcase({ dish, index, id, intro }: { dish: Showcase; index: number; id?: string; intro?: ReactNode }) {
  return (
    <ScrollSequence id={id} name={dish.sequence} frameCount={dish.frameCount} length={3.2}>
      {(progress) => <Overlay dish={dish} progress={progress} index={index} intro={intro} />}
    </ScrollSequence>
  );
}
