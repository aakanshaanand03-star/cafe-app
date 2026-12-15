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
  upi_id: string | null;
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
  /** How the coupon code discounts the cart; null for offers with no code to apply. */
  discount_kind: "percent" | "bogo" | "combo" | null;
  /** Percent off for "percent", the combo price in rupees for "combo". */
  discount_value: number | null;
  /** Dishes the offer covers: eligible items for "bogo", one of each for "combo". */
  item_ids: string[];
  /** Those dishes in words, e.g. "cold coffees". */
  item_label: string | null;
  /** 0 = Sunday … 6 = Saturday (IST); null means every day. */
  days_of_week: number[] | null;
  /** "HH:MM:SS" in IST; null means all day. */
  starts_at: string | null;
  ends_at: string | null;
};

/** One guest review as shown on the website (first name only). */
export type PublicReview = {
  id: string;
  rating: number;
  comment: string | null;
  customer_name: string | null;
  created_at: string;
};

/** The cafe's rating out of 5 from customers who completed an order, plus the latest comments. */
export type ReviewSummary = { average: number | null; count: number; latest: PublicReview[] };

export type CafeData = {
  cafe: Cafe;
  categories: MenuCategory[];
  items: MenuItem[];
  offers: Offer[];
  reviews: ReviewSummary;
};
