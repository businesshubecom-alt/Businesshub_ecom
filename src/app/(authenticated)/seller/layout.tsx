import type { Metadata } from "next";
import type { ReactNode } from "react";
import { SellerGuard } from "@/components/auth/RouteGuards";

export const metadata: Metadata = {
  title: "Seller dashboard — Bznesshub",
  robots: { index: false },
};

export default function SellerLayout({ children }: { children: ReactNode }) {
  return <SellerGuard>{children}</SellerGuard>;
}
