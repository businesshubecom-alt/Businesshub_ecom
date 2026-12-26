import type { Metadata } from "next";
import { BecomeSellerClient } from "@/components/pages/BecomeSellerClient";

export const metadata: Metadata = {
  title: "Become a seller — Bznesshub",
};

export default function BecomeSellerPage() {
  return <BecomeSellerClient />;
}
