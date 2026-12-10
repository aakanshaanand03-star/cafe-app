"use client";

import { useState } from "react";
import { motion, useMotionValueEvent, useScroll } from "framer-motion";
import { ShoppingBag } from "lucide-react";

const links = [
  { href: "#menu", label: "Menu" },
  { href: "#offers", label: "Offers" },
  { href: "#story", label: "Our Story" },
  { href: "#visit", label: "Visit" },
];

export function Navbar({ name }: { name: string }) {
  const { scrollY } = useScroll();
  const [solid, setSolid] = useState(false);
  useMotionValueEvent(scrollY, "change", (y) => setSolid(y > 40));

  return (
    <motion.header
      initial={{ y: -30, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.8, delay: 0.2 }}
      className={`fixed inset-x-0 top-0 z-50 transition-colors duration-500 ${solid ? "bg-black/60 backdrop-blur-md" : "bg-transparent"}`}
    >
      <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
        <a href="#top" className="font-display text-lg font-semibold tracking-[0.2em] text-foam uppercase">
          {name}
        </a>
        <ul className="hidden gap-8 text-xs tracking-[0.25em] text-latte/80 uppercase md:flex">
          {links.map((l) => (
            <li key={l.href}>
              <a href={l.href} className="transition-colors hover:text-honey">
                {l.label}
              </a>
            </li>
          ))}
        </ul>
        <a href="#menu" aria-label="Your order" className="rounded-full border border-latte/20 p-2 text-latte transition-colors hover:border-honey hover:text-honey">
          <ShoppingBag className="h-4 w-4" />
        </a>
      </nav>
    </motion.header>
  );
}
