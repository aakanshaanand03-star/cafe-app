import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import type { MenuCategory, MenuItem } from "@/lib/types";

/** One card per menu category, each opening that category's page. */
export function CategoryGrid({ categories, items }: { categories: MenuCategory[]; items: MenuItem[] }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {categories.map((c, i) => {
        const dishes = items.filter((it) => it.category_id === c.id && it.is_available);
        const from = Math.min(...dishes.map((d) => d.price));
        return (
          <li key={c.id}>
            <Link
              href={`/menu/${c.slug}`}
              className="group relative block aspect-[4/5] overflow-hidden rounded-3xl border border-latte/10 bg-roast sm:aspect-[3/4]"
            >
              {c.image_url && (
                <Image
                  src={c.image_url}
                  alt={c.name}
                  fill
                  priority={i < 4}
                  sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
                  className="object-cover transition-transform duration-[1.2s] ease-out group-hover:scale-110"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-6">
                <span className="text-[11px] tracking-[0.3em] text-honey/80 uppercase">
                  {String(i + 1).padStart(2, "0")} · {dishes.length} types
                </span>
                <h3 className="mt-2 flex items-center justify-between font-display text-3xl font-semibold text-foam">
                  {c.name}
                  <ArrowUpRight className="h-6 w-6 text-honey transition-transform duration-500 group-hover:translate-x-1 group-hover:-translate-y-1" />
                </h3>
                {c.description && <p className="mt-1.5 line-clamp-2 text-sm text-latte/70">{c.description}</p>}
                {dishes.length > 0 && <p className="mt-3 text-xs text-latte/60">From ₹{from}</p>}
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
