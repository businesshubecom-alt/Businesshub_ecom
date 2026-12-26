import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AdminGuard } from "@/components/auth/RouteGuards";

export const metadata: Metadata = {
  title: "Admin dashboard — Bznesshub",
  robots: { index: false },
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <AdminGuard>{children}</AdminGuard>;
}
