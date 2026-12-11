import type { Metadata } from "next";
import { AdminApp } from "@/components/admin/AdminApp";

export const metadata: Metadata = {
  title: "Owner dashboard · Brew & Bloom",
  robots: { index: false, follow: false },
};

/** The cafe owner's private dashboard: sign in, then edit offers from any phone or laptop. */
export default function AdminPage() {
  return <AdminApp />;
}
