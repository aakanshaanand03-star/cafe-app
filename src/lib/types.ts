export type Cafe = {
  id: string;
  slug: string;
  name: string;
  tagline: string | null;
  description: string | null;
  address: string | null;
  city: string | null;
  latitude: number | null;
  longitude: number | null;
  phone: string | null;
  instagram: string | null;
  owner_name: string | null;
  opens_at: string;
  closes_at: string;
  hero_image_url: string | null;
  gallery_urls: string[];
  tags: string[];
  rating: number | null;
};

export type MenuCategory = {
  id: string;
  /** URL-friendly name, e.g. "momos" for /menu/momos. */
  slug: string;
  name: string;
  emoji: string | null;
  description: string | null;
  image_url: string | null;
  sort_order: number;
};

export type MenuItem = {
  id: string;
  category_id: string;
  name: string;
  description: string | null;
  /** Optional group inside a category, e.g. "Hot Coffee" or "Steamed". */
  subcategory: string | null;
  price: number;
  image_url: string | null;
  is_veg: boolean;
  is_bestseller: boolean;
  is_available: boolean;
  sort_order: number;
};

export type Offer = {
  id: string;
  title: string;
  description: string | null;
  badge: string | null;
  code: string | null;
  valid_until: string | null;
};

export type CafeData = {
  cafe: Cafe;
  categories: MenuCategory[];
  items: MenuItem[];
  offers: Offer[];
};
