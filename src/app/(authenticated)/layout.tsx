import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AuthenticatedGuard } from "@/components/auth/RouteGuards";

export const metadata: Metadata = {
  robots: { index: false },
};

export default function AuthenticatedLayout({ children }: { children: ReactNode }) {
  return <AuthenticatedGuard>{children}</AuthenticatedGuard>;
}
