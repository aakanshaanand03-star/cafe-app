import type { ReactNode } from "react";
import { getCafeData } from "@/lib/data";
import { CartProvider } from "@/lib/cart";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { CartDrawer, CartToast } from "@/components/CartDrawer";

/** The customer-facing site: header, cart and footer around every page. */
export default async function SiteLayout({ children }: { children: ReactNode }) {
  const { cafe, categories, items, offers } = await getCafeData();
  const menu = items.filter((i) => i.is_available).map(({ id, name, price }) => ({ id, name, price }));
  return (
    <CartProvider
      cafe={{ id: cafe.id, name: cafe.name, phone: cafe.phone, upiId: cafe.upi_id }}
      offers={offers}
      menu={menu}
    >
      <Navbar name={cafe.name} />
      {children}
      <Footer cafe={cafe} categories={categories} />
      <CartDrawer />
      <CartToast />
    </CartProvider>
  );
}
