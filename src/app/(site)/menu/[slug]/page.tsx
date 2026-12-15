import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCafeData } from "@/lib/data";
import { showcaseFor } from "@/lib/showcases";
import { DishShowcase } from "@/components/sections/DishShowcase";
import { MenuList } from "@/components/menu/MenuList";

export async function generateStaticParams() {
  const { categories } = await getCafeData();
  return categories.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/menu/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const { cafe, categories } = await getCafeData();
  const category = categories.find((c) => c.slug === slug);
  return {
    title: category ? `${category.name} · ${cafe.name}, ${cafe.city ?? "Bhopal"}` : cafe.name,
    description: category?.description ?? undefined,
    alternates: { canonical: `/menu/${slug}` },
  };
}

export default function CategoryPage({ params }: PageProps<"/menu/[slug]">) {
  return (
    <Suspense fallback={<CategorySkeleton />}>
      <Category params={params} />
    </Suspense>
  );
}

/** Same shape as the page (dark hero, category bar, list) so nothing jumps when it arrives. */
function CategorySkeleton() {
  return (
    <main aria-busy>
      <div className="h-[100svh] min-h-[600px] bg-[radial-gradient(ellipse_at_center,#24170f_0%,#000_65%)]" />
      <div className="h-[62px] border-y border-latte/10" />
      <div className="mx-auto max-w-7xl px-6 pt-14">
        <div className="h-3 w-20 animate-pulse rounded bg-latte/10" />
        <div className="mt-4 h-12 w-64 animate-pulse rounded-lg bg-latte/10" />
      </div>
    </main>
  );
}

async function Category({ params }: { params: PageProps<"/menu/[slug]">["params"] }) {
  const { slug } = await params;
  const { categories, items } = await getCafeData();
  const category = categories.find((c) => c.slug === slug);
  if (!category) notFound();

  const dishes = items.filter((i) => i.category_id === category.id && i.is_available);
  const hero = showcaseFor(category, items, `Chef's pick · ${category.name}`);

  return (
    <main>
      {hero && <DishShowcase key={category.id} dish={hero} />}

      {/* Jump between categories */}
      <nav
        aria-label="Menu categories"
        className="sticky top-24 z-30 lg:top-16 border-y border-latte/10 bg-black/80 backdrop-blur-md"
      >
        <ul className="mx-auto flex max-w-7xl gap-2 overflow-x-auto px-6 py-3 [scrollbar-width:none]">
          {categories.map((c) => (
            <li key={c.id} className="shrink-0">
              <Link
                href={`/menu/${c.slug}`}
                aria-current={c.id === category.id ? "page" : undefined}
                className={`flex items-center gap-1.5 rounded-full border px-4 py-2 text-sm transition-colors ${
                  c.id === category.id
                    ? "border-honey bg-honey text-espresso"
                    : "border-latte/15 text-latte/80 hover:border-honey/50 hover:text-honey"
                }`}
              >
                {c.emoji && <span aria-hidden>{c.emoji}</span>}
                {c.name}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <section className="mx-auto max-w-7xl px-6 pt-14 pb-24">
        <p className="text-xs tracking-[0.35em] text-honey/80 uppercase">{dishes.length} types</p>
        <h1 className="mt-2 font-display text-4xl font-semibold text-foam md:text-6xl">
          {category.emoji} {category.name}
        </h1>
        {category.description && <p className="mt-3 max-w-xl text-latte/70">{category.description}</p>}
        <div className="mt-10">
          <MenuList items={dishes} fallbackImage={category.image_url} />
        </div>
      </section>
    </main>
  );
}
