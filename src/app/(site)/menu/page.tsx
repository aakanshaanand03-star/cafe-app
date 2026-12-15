import type { Metadata } from "next";
import { getCafeData } from "@/lib/data";
import { CategoryGrid } from "@/components/menu/CategoryGrid";

export const metadata: Metadata = {
  title: "Menu & Prices · Brew & Bloom, Bhopal",
  description:
    "Full menu with prices: chai, coffee, burgers, pizza, sandwiches, noodles, momos and waffles at Brew & Bloom, Bhopal.",
  alternates: { canonical: "/menu" },
};

export default async function MenuPage() {
  const { categories, items } = await getCafeData();
  return (
    <main className="mx-auto min-h-screen max-w-7xl px-6 pt-32 pb-24">
      <p className="text-xs tracking-[0.35em] text-honey/80 uppercase">Our menu</p>
      <h1 className="mt-3 font-display text-5xl font-semibold text-foam md:text-7xl">
        Pick your <span className="text-honey italic">craving</span>
      </h1>
      <p className="mt-4 max-w-xl text-latte/70">
        {items.length} dishes across {categories.length} categories. Tap one to see it come to life, then add your
        favourites to the cart.
      </p>
      <div className="mt-12">
        <CategoryGrid categories={categories} items={items} />
      </div>
    </main>
  );
}
