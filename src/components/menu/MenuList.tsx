"use client";

import { useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { Flame } from "lucide-react";
import type { MenuItem } from "@/lib/types";
import { OrderButtons } from "@/components/OrderButtons";

type Filter = "all" | "veg" | "nonveg";

export function VegMark({ veg }: { veg: boolean }) {
  return (
    <span
      className={`grid h-4 w-4 shrink-0 place-items-center rounded-[3px] border-[1.5px] ${veg ? "border-veg" : "border-nonveg"}`}
      title={veg ? "Vegetarian" : "Non-vegetarian"}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${veg ? "bg-veg" : "bg-nonveg"}`} />
    </span>
  );
}

/** Every type of dish in one category, grouped (Hot / Cold, Steamed / Fried…) with a veg filter. */
export function MenuList({ items, fallbackImage }: { items: MenuItem[]; fallbackImage: string | null }) {
  const [filter, setFilter] = useState<Filter>("all");
  const hasBoth = items.some((i) => i.is_veg) && items.some((i) => !i.is_veg);
  const shown = items.filter((i) => filter === "all" || (filter === "veg" ? i.is_veg : !i.is_veg));

  // Keep groups in menu order; dishes without a group sit together.
  const groups: { name: string | null; items: MenuItem[] }[] = [];
  for (const item of shown) {
    const group = groups.find((g) => g.name === item.subcategory);
    if (group) group.items.push(item);
    else groups.push({ name: item.subcategory, items: [item] });
  }

  return (
    <div>
      {hasBoth && (
        <div role="group" aria-label="Filter dishes" className="mb-8 flex gap-2">
          {(
            [
              ["all", "All"],
              ["veg", "Veg"],
              ["nonveg", "Non-veg"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setFilter(key)}
              aria-pressed={filter === key}
              className={`flex items-center gap-2 rounded-full border px-4 py-2 text-xs tracking-[0.15em] uppercase transition-colors ${
                filter === key
                  ? "border-honey bg-honey/15 text-honey"
                  : "border-latte/15 text-latte/70 hover:text-latte"
              }`}
            >
              {key !== "all" && <VegMark veg={key === "veg"} />}
              {label}
            </button>
          ))}
        </div>
      )}

      {groups.map((group) => (
        <section key={group.name ?? "all"} className="mb-12 last:mb-0">
          {group.name && (
            <h3 className="mb-5 flex items-center gap-4 font-display text-2xl text-honey italic">
              {group.name}
              <span className="h-px flex-1 bg-gradient-to-r from-honey/40 to-transparent" />
            </h3>
          )}
          <ul className="grid gap-3 lg:grid-cols-2">
            <AnimatePresence initial={false}>
              {group.items.map((item, i) => (
                <motion.li
                  key={item.id}
                  layout
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-40px" }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.5, delay: (i % 2) * 0.06 }}
                  className="flex gap-4 rounded-2xl border border-latte/10 bg-white/[0.03] p-4 transition-colors hover:border-honey/30 hover:bg-white/[0.05]"
                >
                  {item.image_url && (
                    <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-roast sm:h-24 sm:w-24">
                      <Image src={item.image_url} alt={item.name} fill sizes="96px" className="object-cover" />
                    </div>
                  )}
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-2">
                        <VegMark veg={item.is_veg} />
                        <h4 className="font-display text-lg leading-tight text-foam">{item.name}</h4>
                      </div>
                      <span className="shrink-0 font-display text-lg text-foam">₹{item.price}</span>
                    </div>
                    {item.is_bestseller && (
                      <span className="mt-1.5 flex w-fit items-center gap-1 rounded-full bg-caramel/15 px-2 py-0.5 text-[10px] tracking-[0.15em] text-honey uppercase">
                        <Flame className="h-3 w-3" /> Bestseller
                      </span>
                    )}
                    {item.description && (
                      <p className="mt-1.5 text-sm leading-snug text-latte/65">{item.description}</p>
                    )}
                    <div className="mt-3">
                      <OrderButtons
                        size="sm"
                        dish={{
                          id: item.id,
                          name: item.name,
                          price: item.price,
                          isVeg: item.is_veg,
                          image: item.image_url ?? fallbackImage,
                        }}
                      />
                    </div>
                  </div>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        </section>
      ))}
    </div>
  );
}
