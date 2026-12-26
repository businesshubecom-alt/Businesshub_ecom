import type { Metadata } from "next";
import { CheckoutClient } from "@/components/pages/CheckoutClient";

export const metadata: Metadata = {
  title: "Checkout — Bznesshub",
  robots: { index: false },
};

export default function CheckoutPage() {
  return <CheckoutClient />;
}
