import type { Cafe } from "@/lib/types";
import { CANONICAL_URL } from "@/lib/site";

/** "Prabhatam Plaza, 3rd Floor, Patel Nagar, Bhopal, Madhya Pradesh 462022" as schema.org address parts. */
function postalAddress(address: string, city: string | null) {
  const parts = address
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
  const postalCode = address.match(/\b\d{6}\b/)?.[0];
  const last = parts
    .at(-1)
    ?.replace(/\b\d{6}\b/, "")
    .trim();
  const street = parts.slice(0, -1).filter((p) => !city || p.toLowerCase() !== city.toLowerCase());
  return {
    "@type": "PostalAddress",
    streetAddress: street.join(", "),
    addressLocality: city ?? undefined,
    addressRegion: last || undefined,
    postalCode,
    addressCountry: "IN",
  };
}

const hhmm = (t: string) => t.slice(0, 5);

/**
 * Tells Google, in its own format, that this is a cafe: where it is, when it's open, its phone and menu.
 * Google uses this for local searches like "cafe near me" alongside the cafe's Google Business Profile.
 */
export function LocalBusinessJsonLd({ cafe }: { cafe: Cafe }) {
  const data = {
    "@context": "https://schema.org",
    "@type": "CafeOrCoffeeShop",
    "@id": `${CANONICAL_URL}/#cafe`,
    name: cafe.name,
    description: cafe.description ?? cafe.tagline ?? undefined,
    url: CANONICAL_URL,
    image: cafe.hero_image_url ?? undefined,
    telephone: cafe.phone ?? undefined,
    address: cafe.address ? postalAddress(cafe.address, cafe.city) : undefined,
    geo:
      cafe.latitude != null && cafe.longitude != null
        ? { "@type": "GeoCoordinates", latitude: cafe.latitude, longitude: cafe.longitude }
        : undefined,
    openingHoursSpecification: {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
      opens: hhmm(cafe.opens_at),
      closes: hhmm(cafe.closes_at),
    },
    servesCuisine: ["Cafe", "Coffee", "Chai", "Indian", "Fast food"],
    priceRange: "₹",
    currenciesAccepted: "INR",
    paymentAccepted: "Cash, UPI",
    hasMenu: `${CANONICAL_URL}/menu`,
    areaServed: cafe.city ?? undefined,
  };
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
