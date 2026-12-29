import type { ReactNode } from "react";
import { RoleGuard } from "@/components/common/RoleGuard";
import { AccountShell } from "@/components/customer/AccountShell";

export default function AccountLayout({ children }: { children: ReactNode }) {
  return (
    <RoleGuard>
      <AccountShell>{children}</AccountShell>
    </RoleGuard>
  );
}
