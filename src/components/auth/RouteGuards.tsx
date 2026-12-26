"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { canAccessRole, type AppRole } from "@/lib/role-guards";
import { getDemoRole, getDemoSellerApplicationStatus, getDemoSellerApproved } from "@/lib/demo-session";
import { getActiveLocalUser } from "@/lib/local-store";
import { adminDashboardNav, DashboardShell, sellerDashboardNav } from "@/components/site/Dashboard";
import { Skeleton } from "@/components/ui/skeleton";

function GuardLoading() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12">
      <Skeleton className="h-10 w-48" />
      <Skeleton className="mt-6 h-64 w-full" />
    </div>
  );
}

function currentRoles(): AppRole[] | null {
  const demoRole = getDemoRole();
  if (demoRole === "admin") return ["super_admin"];
  if (demoRole === "seller") return ["seller"];
  if (demoRole === "customer") return getDemoSellerApproved() ? ["customer", "seller"] : ["customer"];

  const localUser = getActiveLocalUser();
  if (!localUser) return null;
  return getDemoSellerApplicationStatus(localUser.id) === "approved" ? ["customer", "seller"] : ["customer"];
}

export function AuthenticatedGuard({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    const roles = currentRoles();
    if (!roles) {
      router.replace("/auth");
      return;
    }
    setAllowed(true);
  }, [router]);

  if (!allowed) return <GuardLoading />;
  return <>{children}</>;
}

export function AdminGuard({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    const roles = currentRoles();
    if (!roles) {
      router.replace("/auth");
      return;
    }
    if (!canAccessRole(roles, "super_admin")) {
      router.replace("/");
      return;
    }
    setAllowed(true);
  }, [router]);

  if (!allowed) return <GuardLoading />;
  return (
    <DashboardShell variant="admin" nav={adminDashboardNav}>
      {children}
    </DashboardShell>
  );
}

export function SellerGuard({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    const roles = currentRoles();
    if (!roles) {
      router.replace("/auth");
      return;
    }
    if (!canAccessRole(roles, "seller")) {
      router.replace("/become-seller");
      return;
    }
    setAllowed(true);
  }, [router]);

  if (!allowed) return <GuardLoading />;
  return (
    <DashboardShell variant="seller" nav={sellerDashboardNav}>
      {children}
    </DashboardShell>
  );
}
