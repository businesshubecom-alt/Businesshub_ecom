import type { Metadata } from "next";
import { OrdersClient } from "@/components/pages/OrdersClient";

export const metadata: Metadata = {
  title: "Your orders — Bznesshub",
  robots: { index: false },
};

export default function OrdersPage() {
  return <OrdersClient />;
}
