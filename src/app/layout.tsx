import type { Metadata, Viewport } from "next";
import "@fontsource-variable/fraunces";
import "@fontsource-variable/inter";
import "./globals.css";
import { getCafeData } from "@/lib/data";
import { CartProvider } from "@/lib/cart";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { CartDrawer, CartToast } from "@/components/CartDrawer";

export const metadata: Metadata = {
  title: "Brew & Bloom · Cozy Cafe in Bhopal",
  description:
    "Hand-brewed coffee, kulhad chai, fresh bakes and warm corners. Explore the menu, today's offers and the cozy vibe of Brew & Bloom, Bhopal.",
};

export const viewport: Viewport = {
  themeColor: "#160e09",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const { cafe, categories, offers } = await getCafeData();
  return (
    <html lang="en" className="h-full antialiased">
      <body className="grain min-h-full bg-black">
        <CartProvider cafe={{ name: cafe.name, phone: cafe.phone }} offers={offers}>
          <Navbar name={cafe.name} />
          {children}
          <Footer cafe={cafe} categories={categories} />
          <CartDrawer />
          <CartToast />
        </CartProvider>
      </body>
    </html>
  );
}
