import type { Metadata, Viewport } from "next";
import "@fontsource-variable/fraunces";
import "@fontsource-variable/inter";
import "./globals.css";
import { CANONICAL_URL } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(CANONICAL_URL),
  title: "Brew & Bloom · Cozy Cafe in Bhopal",
  description:
    "Hand-brewed coffee, kulhad chai, fresh bakes and warm corners. Explore the menu, today's offers and the cozy vibe of Brew & Bloom, Bhopal.",
  applicationName: "Brew & Bloom",
  openGraph: { type: "website", locale: "en_IN", siteName: "Brew & Bloom" },
  // The code Google Search Console gives when the owner verifies the site (set it in Vercel).
  verification: process.env.GOOGLE_SITE_VERIFICATION ? { google: process.env.GOOGLE_SITE_VERIFICATION } : undefined,
};

export const viewport: Viewport = {
  themeColor: "#160e09",
};

/** The document shell shared by the public site and the owner's admin page. */
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-IN" className="h-full antialiased">
      <body className="grain min-h-full bg-black">{children}</body>
    </html>
  );
}
