import { getCafeData } from "@/lib/data";
import { CartProvider } from "@/lib/cart";
import { Navbar } from "@/components/Navbar";
import { CafeIntro } from "@/components/CafeIntro";
import { CartDrawer, CartToast } from "@/components/CartDrawer";
import { DishShowcase, type Showcase } from "@/components/sections/DishShowcase";

export default async function Home() {
  const { cafe, items } = await getCafeData();

  const burger = items.find((i) => i.name === "Paneer Tikka Burger");
  const showcases: Showcase[] = burger
    ? [
        {
          itemId: burger.id,
          image: burger.image_url ?? "/images/paneer-tikka-burger.jpg",
          video: "/videos/burger",
          poster: "/videos/burger-start.jpg",
          title: "Paneer Tikka",
          accent: "Burger",
          description: "Smoky tandoor-charred paneer, crisp lettuce, tomato, red onion and our house mint mayo, stacked on a toasted brioche bun.",
          price: burger.price,
          isVeg: burger.is_veg,
        },
      ]
    : [];

  return (
    <CartProvider cafe={{ name: cafe.name, phone: cafe.phone }}>
      <main className="bg-black">
        <Navbar name={cafe.name} />
        {showcases.map((dish, i) => (
          <DishShowcase
            key={dish.itemId}
            id={i === 0 ? "top" : undefined}
            dish={dish}
            index={i}
            intro={i === 0 ? <CafeIntro name={cafe.name} city={cafe.city} tagline={cafe.tagline} /> : undefined}
            introDuration={2600}
          />
        ))}
        <div className="h-screen" />
      </main>
      <CartDrawer />
      <CartToast />
    </CartProvider>
  );
}
