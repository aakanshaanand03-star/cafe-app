import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getCafeData } from "@/lib/data";
import { HOME_SIGNATURES, showcaseFor, type Showcase } from "@/lib/showcases";
import { CafeIntro } from "@/components/CafeIntro";
import { SignatureSlides } from "@/components/sections/SignatureSlides";
import { CategoryGrid } from "@/components/menu/CategoryGrid";
import { Offers } from "@/components/sections/Offers";
import { Story } from "@/components/sections/Story";
import { Visit } from "@/components/sections/Visit";
import { GuestReviews } from "@/components/sections/GuestReviews";
import { Reveal } from "@/components/Reveal";
import { areaOf } from "@/lib/site";

/** Says where the cafe is, in the words people search with ("cafe in Patel Nagar, Bhopal"). */
export async function generateMetadata(): Promise<Metadata> {
  const { cafe } = await getCafeData();
  const place = [areaOf(cafe.address), cafe.city].filter(Boolean).join(", ");
  const title = `${cafe.name} · Cafe in ${place || "your city"} | Coffee, Chai & Snacks`;
  const description = `${cafe.name} is a cozy cafe in ${place}: hand-brewed coffee, kulhad chai, burgers, pizza, momos and waffles at student-friendly prices. See the menu, today's offers and order from your table.`;
  return {
    title,
    description,
    alternates: { canonical: "/" },
    openGraph: { title, description, url: "/", images: cafe.hero_image_url ? [cafe.hero_image_url] : undefined },
  };
}

export default async function Home() {
  const { cafe, categories, items, offers, reviews } = await getCafeData();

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

      <section id="menu" className="scroll-mt-24 lg:scroll-mt-20 mx-auto max-w-7xl px-6 py-24">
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

      {offers.length > 0 && (
        <section id="offers" className="scroll-mt-24 lg:scroll-mt-20 mx-auto max-w-7xl px-6 py-24">
          <Reveal className="mb-10">
            <p className="text-xs tracking-[0.35em] text-honey/80 uppercase">Today&apos;s offers</p>
            <h2 className="mt-3 font-display text-4xl font-semibold text-foam md:text-5xl">
              Little <span className="text-honey italic">treats</span>, just for you
            </h2>
          </Reveal>
          <Offers offers={offers} />
        </section>
      )}

      <section id="story" className="scroll-mt-24 lg:scroll-mt-20 mx-auto max-w-7xl px-6 py-24">
        <Story cafe={cafe} dishCount={items.length} reviews={reviews} />
      </section>

      {reviews.average && (
        <section id="reviews" className="scroll-mt-24 lg:scroll-mt-20 mx-auto max-w-7xl px-6 py-16">
          <GuestReviews reviews={reviews} />
        </section>
      )}

      <section id="visit" className="scroll-mt-24 lg:scroll-mt-20 mx-auto max-w-7xl px-6 pt-12 pb-24">
        <Visit cafe={cafe} />
      </section>
    </main>
  );
}
