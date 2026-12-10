import { getCafeData } from "@/lib/data";
import { Navbar } from "@/components/Navbar";
import { DishShowcase, type Showcase } from "@/components/sections/DishShowcase";

const showcases: Showcase[] = [
  {
    sequence: "burger",
    frameCount: 120,
    eyebrow: "Built fresh, layer by layer",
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
      <DishShowcase
        id="top"
        dish={showcases[0]}
        index={0}
        intro={
          <>
            <p className="text-xs tracking-[0.4em] text-honey/80 uppercase">{cafe.city} · Est. 2024</p>
            <h1 className="mt-3 font-display text-[clamp(3rem,9vw,7.5rem)] leading-none font-semibold text-foam">
              {cafe.name.split(" & ")[0]} <span className="text-honey italic">&amp; {cafe.name.split(" & ")[1]}</span>
            </h1>
            <p className="mt-3 text-sm tracking-[0.3em] text-latte/70 uppercase">Scroll to build your plate</p>
          </>
        }
      />
      <div className="h-screen" />
    </main>
  );
}
