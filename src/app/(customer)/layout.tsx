import type { ReactNode } from "react";
import { CustomerShell } from "@/components/customer/CustomerShell";

export default function CustomerLayout({ children }: { children: ReactNode }) {
  return <CustomerShell>{children}</CustomerShell>;
}
