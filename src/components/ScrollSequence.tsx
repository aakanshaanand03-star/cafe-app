"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { motion, useMotionValueEvent, useScroll, useTransform, type MotionValue } from "framer-motion";

type Props = {
  /** Folder under /public/sequences containing lg/ and sm/ frame folders, e.g. "burger". */
  name: string;
  frameCount: number;
  /** How many screen-heights of scrolling the animation lasts. */
  length?: number;
  /** Overlay content; receives the 0→1 scroll progress for its own animations. */
  children?: (progress: MotionValue<number>) => ReactNode;
  id?: string;
};

const frameUrl = (name: string, size: "lg" | "sm", i: number) =>
  `/sequences/${name}/${size}/${String(i + 1).padStart(3, "0")}.webp`;

/**
 * Apple-style scroll animation: a realistic video, pre-split into frames,
 * is drawn on a pinned full-screen canvas. Scrolling moves through the frames
 * forwards and backwards, so the food assembles as the visitor scrolls.
 */
export function ScrollSequence({ name, frameCount, length = 3, children, id }: Props) {
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const images = useRef<HTMLImageElement[]>([]);
  const current = useRef(0);
  const [loaded, setLoaded] = useState(0);

  const { scrollYProgress } = useScroll({ target: section, offset: ["start start", "end end"] });

  // Draw a frame scaled to cover the canvas (like CSS object-fit: cover).
  const draw = (index: number) => {
    const c = canvas.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    // Use the nearest frame that has finished loading.
    let i = index;
    while (i > 0 && !images.current[i]?.complete) i--;
    const img = images.current[i];
    if (!img?.complete || !img.naturalWidth) return;
    // The food is shot on pure black, so fitting the whole frame blends seamlessly into the page.
    // On tall phone screens, zoom in a little so the dish isn't tiny.
    const contain = Math.min(c.width / img.naturalWidth, c.height / img.naturalHeight);
    const cover = Math.max(c.width / img.naturalWidth, c.height / img.naturalHeight);
    const portrait = c.height > c.width;
    const scale = portrait ? Math.max(contain, cover * 0.5) : contain * 0.82;
    const w = img.naturalWidth * scale;
    const h = img.naturalHeight * scale;
    // Leave room for the title above (desktop) or the dish details below (phones).
    const shiftY = c.height * (portrait ? -0.05 : 0.09);
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(img, (c.width - w) / 2, (c.height - h) / 2 + shiftY, w, h);
  };

  // Load frames: first frame immediately, then the rest in order.
  useEffect(() => {
    const size = window.innerWidth < 768 ? "sm" : "lg";
    let cancelled = false;
    let count = 0;
    images.current = Array.from({ length: frameCount }, (_, i) => {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => {
        if (cancelled) return;
        count++;
        setLoaded(count);
        if (i === 0 || i === current.current) draw(current.current);
      };
      img.src = frameUrl(name, size, i);
      return img;
    });
    return () => {
      cancelled = true;
    };
     
  }, [name, frameCount]);

  // Keep the canvas sharp on any screen.
  useEffect(() => {
    const resize = () => {
      const c = canvas.current;
      if (!c) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      c.width = c.clientWidth * dpr;
      c.height = c.clientHeight * dpr;
      draw(current.current);
    };
    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
     
  }, []);

  useMotionValueEvent(scrollYProgress, "change", (v) => {
    const index = Math.min(frameCount - 1, Math.max(0, Math.round(v * (frameCount - 1))));
    if (index !== current.current) {
      current.current = index;
      requestAnimationFrame(() => draw(index));
    }
  });

  const progressWidth = useTransform(scrollYProgress, [0, 1], ["0%", "100%"]);

  return (
    <section ref={section} id={id} className="relative bg-black" style={{ height: `${length * 100}svh` }}>
      <div className="sticky top-0 h-[100svh] w-full overflow-hidden">
        <canvas ref={canvas} className="absolute inset-0 h-full w-full" aria-hidden />
        {/* Soft vignette so the frame melts into the black page */}
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_45%,rgba(0,0,0,0.85)_100%)]" />
        {loaded < Math.min(12, frameCount) && (
          <div className="absolute inset-0 grid place-items-center text-xs tracking-[0.3em] text-latte/60 uppercase">Preparing…</div>
        )}
        {children?.(scrollYProgress)}
        <motion.div style={{ width: progressWidth }} className="absolute bottom-0 left-0 h-px bg-honey/60" />
      </div>
    </section>
  );
}
