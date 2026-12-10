import { getCafeData } from "@/lib/data";
import { Navbar } from "@/components/Navbar";
import { CafeIntro } from "@/components/CafeIntro";
import { DishShowcase, type Showcase } from "@/components/sections/DishShowcase";

const showcases: Showcase[] = [
  {
    video: "/videos/burger",
    poster: "/videos/burger-start.jpg",
    title: "Paneer Tikka",
    accent: "Burger",
    description: "Smoky tandoor-charred paneer, crisp lettuce, tomato, red onion and our house mint mayo, stacked on a toasted brioche bun.",
    price: 220,
    isVeg: true,
  },
];

export default async function Home() {
  const { cafe } = await getCafeData();
  return (
    <main className="bg-black">
      <Navbar name={cafe.name} />
      <DishShowcase id="top" dish={showcases[0]} index={0} intro={<CafeIntro name={cafe.name} city={cafe.city} tagline={cafe.tagline} />} introDuration={2600} />
      <div className="h-screen" />
    </main>
  );
}
