import type { Metadata } from "next";
import { AdminApp } from "@/components/admin/AdminApp";
import { whatsAppApiConfig } from "@/lib/whatsapp-api";

export const metadata: Metadata = {
  title: "Owner dashboard · Brew & Bloom",
  robots: { index: false, follow: false },
};

/** The cafe owner's private dashboard: sign in, then edit offers from any phone or laptop. */
export default function AdminPage() {
  // While the site is private, its key goes into the table QR codes, so scanning a table opens the site directly.
  return (
    <AdminApp
      accessCode={
        process.env.SITE_PRIVATE?.trim().toLowerCase() === "on" ? process.env.DEMO_ACCESS_CODE?.trim() || null : null
      }
      autoWhatsApp={whatsAppApiConfig() !== null}
    />
  );
}
