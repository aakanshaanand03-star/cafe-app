import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getCafeData } from "@/lib/data";
import { HOME_SIGNATURES, showcaseFor, type Showcase } from "@/lib/showcases";
import { CafeIntro } from "@/components/CafeIntro";
import { SignatureSlides } from "@/components/sections/SignatureSlides";
import { CategoryGrid } from "@/components/menu/CategoryGrid";

export default async function Home() {
  const { cafe, categories, items } = await getCafeData();

  const signatures = HOME_SIGNATURES.map((slug, i) => {
    const category = categories.find((c) => c.slug === slug);
    return category && showcaseFor(category, items, `${String(i + 1).padStart(2, "0")} · Signature`);
  }).filter((s): s is Showcase => Boolean(s));

  return (
    <main>
      <SignatureSlides
        dishes={signatures}
        intro={<CafeIntro name={cafe.name} city={cafe.city} tagline={cafe.tagline} />}
      />

      <section id="menu" className="mx-auto max-w-7xl px-6 py-24">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="text-xs tracking-[0.35em] text-honey/80 uppercase">The menu</p>
            <h2 className="mt-3 font-display text-4xl font-semibold text-foam md:text-5xl">
              Something for <span className="text-honey italic">every craving</span>
            </h2>
          </div>
          <Link
            href="/menu"
            className="flex items-center gap-2 rounded-full border border-latte/20 px-5 py-2.5 text-sm text-latte transition-colors hover:border-honey hover:text-honey"
          >
            Full menu <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <CategoryGrid categories={categories} items={items} />
      </section>
    </main>
  );
}
