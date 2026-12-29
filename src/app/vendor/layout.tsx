import type { Metadata } from "next";
import type { ReactNode } from "react";
import { VendorShell } from "@/components/vendor/VendorShell";

export const metadata: Metadata = {
  title: "Vendor Dashboard — Bzness Hub",
  robots: { index: false },
};

export default function VendorLayout({ children }: { children: ReactNode }) {
  return <VendorShell>{children}</VendorShell>;
}
