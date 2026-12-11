import type { MenuCategory, MenuItem } from "./types";

/** How the dish comes together on screen. */
export type ShowcaseMedia =
  /** A real assembly video; `.webm` and `.mp4` files must exist at `src`. */
  | { kind: "video"; src: string; poster: string }
  /** A photo that is revealed with a cinematic light-up. */
  | { kind: "image"; src: string };

export type Showcase = {
  /** Menu item id, so the cart and WhatsApp order use the real menu entry. */
  itemId: string;
  /** Full dish name as on the menu (used in the cart and WhatsApp order). */
  name: string;
  /** Small label above the title, e.g. "Signature" or "Chai". */
  eyebrow: string;
  title: string;
  accent: string;
  description: string;
  price: number;
  isVeg: boolean;
  /** Photo shown in the cart. */
  image: string;
  media: ShowcaseMedia;
  /**
   * On phones: "large" for footage with lots of empty black around the dish (the burger),
   * "fit" for photos where the dish fills the frame, so it stays inside the screen.
   */
  phoneSize: "large" | "fit";
  /** How much faster than real time the assembly video plays. */
  speed: number;
};

/**
 * Categories with a hand-made assembly animation, and the dish each one shows.
 * Others use their cover photo and their first bestseller.
 */
const ANIMATED: Record<
  string,
  { item: string; title: string; accent: string; video: string; image?: string; large?: boolean; speed?: number }
> = {
  burgers: {
    item: "Paneer Tikka Burger",
    large: true,
    speed: 2.4,
    title: "Paneer Tikka",
    accent: "Burger",
    video: "/videos/burger",
  },
  chai: {
    item: "Masala Chai",
    title: "Masala",
    accent: "Chai",
    video: "/videos/chai",
    image: "https://res.cloudinary.com/neyabn0m/image/upload/cafe-app/stages/chai-3.webp",
  },
  pizza: {
    item: "Farmhouse Pizza",
    title: "Farmhouse",
    accent: "Pizza",
    video: "/videos/pizza",
    image: "https://res.cloudinary.com/neyabn0m/image/upload/cafe-app/stages/pizza-3b.webp",
  },
};

/** The three signature dishes on the home page, in this order. */
export const HOME_SIGNATURES = ["burgers", "pizza", "chai"];

function splitName(name: string) {
  const words = name.split(" ");
  if (words.length === 1) return { title: name, accent: "" };
  return { title: words.slice(0, -1).join(" "), accent: words.at(-1)! };
}

export function showcaseFor(category: MenuCategory, items: MenuItem[], eyebrow?: string): Showcase | null {
  const inCategory = items.filter((i) => i.category_id === category.id && i.is_available);
  const animated = ANIMATED[category.slug];
  const item =
    (animated && inCategory.find((i) => i.name === animated.item)) ??
    inCategory.find((i) => i.is_bestseller) ??
    inCategory[0];
  if (!item) return null;

  const cover = category.image_url ?? item.image_url ?? "";
  const { title, accent } = animated ?? splitName(item.name);
  return {
    itemId: item.id,
    name: item.name,
    eyebrow: eyebrow ?? category.name,
    title,
    accent,
    description: item.description ?? "",
    price: item.price,
    isVeg: item.is_veg,
    image: item.image_url ?? animated?.image ?? cover,
    media: animated
      ? {
          kind: "video",
          src: animated.video,
          poster: `${animated.video}-start.jpg`,
        }
      : { kind: "image", src: cover },
    phoneSize: animated?.large ? "large" : "fit",
    speed: animated?.speed ?? 1.7,
  };
}
