import Link from "next/link";
import type { Cafe, MenuCategory } from "@/lib/types";

export function Footer({ cafe, categories }: { cafe: Cafe; categories: MenuCategory[] }) {
  return (
    <footer className="border-t border-latte/10 bg-black">
      <div className="mx-auto grid max-w-7xl gap-10 px-6 py-14 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <p className="font-display text-2xl font-semibold tracking-[0.2em] text-foam uppercase">{cafe.name}</p>
          {cafe.tagline && <p className="mt-2 font-display text-latte/70 italic">{cafe.tagline}</p>}
          {cafe.address && <p className="mt-4 text-sm text-latte/50">{cafe.address}</p>}
        </div>
        <nav aria-label="Menu">
          <p className="text-xs tracking-[0.3em] text-honey/80 uppercase">Menu</p>
          <ul className="mt-4 grid grid-cols-2 gap-2 text-sm text-latte/70">
            {categories.map((c) => (
              <li key={c.id}>
                <Link href={`/menu/${c.slug}`} className="hover:text-honey">
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label="Explore">
          <p className="text-xs tracking-[0.3em] text-honey/80 uppercase">Explore</p>
          <ul className="mt-4 space-y-2 text-sm text-latte/70">
            {[
              ["/#top", "Signature dishes"],
              ["/#offers", "Offers"],
              ["/#story", "Our story"],
              ["/#visit", "Visit us"],
            ].map(([href, label]) => (
              <li key={href}>
                <Link href={href} className="hover:text-honey">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <p className="border-t border-latte/5 py-6 text-center text-xs text-latte/40">
        © {cafe.name} · Made with love in {cafe.city ?? "India"}
      </p>
    </footer>
  );
}
