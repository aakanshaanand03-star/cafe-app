import type { ReactNode } from "react";
import { getCafeData } from "@/lib/data";
import { CartProvider } from "@/lib/cart";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { CartDrawer, CartToast } from "@/components/CartDrawer";
import { LocalBusinessJsonLd } from "@/components/LocalBusinessJsonLd";
import { ReviewPrompt } from "@/components/ReviewPrompt";

/** The customer-facing site: header, cart and footer around every page. */
export default async function SiteLayout({ children }: { children: ReactNode }) {
  const { cafe, categories, items, offers } = await getCafeData();
  const menu = items.filter((i) => i.is_available).map(({ id, name, price }) => ({ id, name, price }));
  // Orders can go to a different WhatsApp number than the cafe's own (e.g. the WhatsApp Business number that
  // sends automatic replies): the customer's order message is what lets that number reply for 24 hours.
  const orderPhone = process.env.WHATSAPP_ORDER_NUMBER?.replace(/\D/g, "") || cafe.phone;
  return (
    <CartProvider
      cafe={{ id: cafe.id, name: cafe.name, phone: orderPhone, upiId: cafe.upi_id }}
      offers={offers}
      menu={menu}
    >
      <LocalBusinessJsonLd cafe={cafe} />
      <Navbar name={cafe.name} />
      {children}
      <Footer cafe={cafe} categories={categories} />
      <CartDrawer />
      <CartToast />
      <ReviewPrompt />
    </CartProvider>
  );
}
