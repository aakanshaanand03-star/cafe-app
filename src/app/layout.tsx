import type { Metadata, Viewport } from "next";
import "@fontsource-variable/fraunces";
import "@fontsource-variable/inter";
import "./globals.css";

export const metadata: Metadata = {
  title: "Brew & Bloom · Cozy Cafe in Bhopal",
  description:
    "Hand-brewed coffee, kulhad chai, fresh bakes and warm corners. Explore the menu, today's offers and the cozy vibe of Brew & Bloom, Bhopal.",
};

export const viewport: Viewport = {
  themeColor: "#160e09",
};

/** The document shell shared by the public site and the owner's admin page. */
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="grain min-h-full bg-black">{children}</body>
    </html>
  );
}
