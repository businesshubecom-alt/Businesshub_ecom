import type { Metadata } from "next";
import { WishlistClient } from "@/components/pages/WishlistClient";

export const metadata: Metadata = {
  title: "Your wishlist — Bznesshub",
  robots: { index: false },
};

export default function WishlistPage() {
  return <WishlistClient />;
}
