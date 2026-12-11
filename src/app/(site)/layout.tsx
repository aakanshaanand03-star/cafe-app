import type { ReactNode } from "react";
import { getCafeData } from "@/lib/data";
import { CartProvider } from "@/lib/cart";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { CartDrawer, CartToast } from "@/components/CartDrawer";

/** The customer-facing site: header, cart and footer around every page. */
export default async function SiteLayout({ children }: { children: ReactNode }) {
  const { cafe, categories, offers } = await getCafeData();
  return (
    <CartProvider cafe={{ id: cafe.id, name: cafe.name, phone: cafe.phone }} offers={offers}>
      <Navbar name={cafe.name} />
      {children}
      <Footer cafe={cafe} categories={categories} />
      <CartDrawer />
      <CartToast />
    </CartProvider>
  );
}
