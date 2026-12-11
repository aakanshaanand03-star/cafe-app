"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "framer-motion";
import { useCart } from "@/lib/cart";
import { BookOpen, ShoppingBag } from "lucide-react";

/** Home-page sections linked from the header: inline on laptops, in a slim second row on phones. */
const SECTIONS = [
  ["/#offers", "Offers"],
  ["/#story", "Our story"],
  ["/#visit", "Visit"],
] as const;

export function Navbar({ name }: { name: string }) {
  const { scrollY } = useScroll();
  const [solid, setSolid] = useState(false);
  useMotionValueEvent(scrollY, "change", (y) => setSolid(y > 40));
  const { count, setOpen, addedTick } = useCart();
  const path = usePathname();
  const onMenu = path.startsWith("/menu");

  return (
    <motion.header
      initial={{ y: -30, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.8, delay: 0.2 }}
      className={`fixed inset-x-0 top-0 z-50 transition-colors duration-500 ${solid ? "bg-black/60 backdrop-blur-md" : "bg-transparent"}`}
    >
      <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
        <Link href="/" className="font-display text-base font-semibold tracking-[0.2em] text-foam uppercase sm:text-lg">
          {name}
        </Link>
        <ul className="hidden gap-7 text-xs tracking-[0.25em] text-latte/80 uppercase lg:flex">
          {SECTIONS.map(([href, label]) => (
            <li key={href}>
              <Link href={href} className="transition-colors hover:text-honey">
                {label}
              </Link>
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/menu"
            aria-current={onMenu ? "page" : undefined}
            className={`flex items-center gap-2 rounded-full border px-3 py-2 text-xs tracking-[0.2em] uppercase transition-colors ${
              onMenu ? "border-honey text-honey" : "border-latte/20 text-latte hover:border-honey hover:text-honey"
            }`}
          >
            <BookOpen className="h-4 w-4" />
            Menu
          </Link>
          <motion.button
            key={addedTick}
            onClick={() => setOpen(true)}
            aria-label={`Open cart, ${count} item${count === 1 ? "" : "s"}`}
            animate={addedTick ? { scale: [1, 1.3, 0.9, 1.1, 1] } : undefined}
            transition={{ duration: 0.6 }}
            className="relative flex items-center gap-2 rounded-full border border-latte/20 px-3 py-2 text-latte transition-colors hover:border-honey hover:text-honey"
          >
            <ShoppingBag className="h-4 w-4" />
            <span className="hidden text-xs tracking-[0.2em] uppercase sm:inline">Cart</span>
            <AnimatePresence>
              {count > 0 && (
                <motion.span
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  exit={{ scale: 0 }}
                  className="absolute -top-1.5 -right-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-honey px-1 text-[11px] font-semibold text-espresso"
                >
                  {count}
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>
        </div>
      </nav>
      <ul className="mx-auto flex h-8 max-w-7xl items-start justify-end gap-5 px-6 text-[10px] tracking-[0.25em] text-latte/80 uppercase lg:hidden">
        {SECTIONS.map(([href, label]) => (
          <li key={href}>
            <Link href={href} className="transition-colors hover:text-honey">
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </motion.header>
  );
}
