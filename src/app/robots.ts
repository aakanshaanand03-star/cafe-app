import type { MetadataRoute } from "next";
import { CANONICAL_URL } from "@/lib/site";

/** Lets search engines read the customer website, but not the owner's pages, bills or table links. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/pay", "/t/"] },
    sitemap: `${CANONICAL_URL}/sitemap.xml`,
    host: CANONICAL_URL,
  };
}
