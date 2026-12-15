import type { MetadataRoute } from "next";
import { getCafeData } from "@/lib/data";
import { CANONICAL_URL } from "@/lib/site";

/** Every customer page, so Google finds the menu sections too. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { categories } = await getCafeData();
  return [
    { url: CANONICAL_URL, changeFrequency: "weekly", priority: 1 },
    { url: `${CANONICAL_URL}/menu`, changeFrequency: "weekly", priority: 0.9 },
    ...categories.map((c) => ({
      url: `${CANONICAL_URL}/menu/${c.slug}`,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
  ];
}
