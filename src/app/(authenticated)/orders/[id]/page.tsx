import type { Metadata } from "next";
import { OrderDetailClient } from "@/components/pages/OrderDetailClient";

export const metadata: Metadata = {
  title: "Order details — Bznesshub",
  robots: { index: false },
};

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <OrderDetailClient orderId={id} />;
}
