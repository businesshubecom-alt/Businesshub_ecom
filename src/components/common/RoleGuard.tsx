"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { useAuth } from "@/hooks";
import { vendorService } from "@/services/vendor.service";
import type { UserRole, Vendor } from "@/types";
import { Button } from "@/components/ui/button";
import { LoadingSkeleton } from "./States";

function dashboardHomeForRole(role: UserRole): string {
  if (role === "admin") return "/admin/dashboard";
  if (role === "vendor") return "/vendor/dashboard";
  return "/customer/dashboard";
}

export function RoleGuard({
  requiredRole,
  requireApprovedVendor = false,
  children,
}: {
  requiredRole?: UserRole;
  requireApprovedVendor?: boolean;
  children: ReactNode;
}) {
  const router = useRouter();
  const { user, initialized } = useAuth();
  const [vendor, setVendor] = useState<Vendor | null | undefined>(undefined);

  useEffect(() => {
    if (!initialized) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    if (requireApprovedVendor && (user.roles.includes("vendor") || user.role === "vendor")) {
      void vendorService.getMyVendorProfile().then(setVendor);
    } else {
      setVendor(null);
    }
  }, [initialized, user, requireApprovedVendor, router]);

  if (!initialized || !user || (requireApprovedVendor && vendor === undefined)) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12">
        <LoadingSkeleton rows={4} />
      </div>
    );
  }

  if (user.isBlocked || user.isActive === false || user.status !== "active") {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <ShieldAlert className="mx-auto size-10 text-destructive" />
        <h1 className="mt-4 text-xl font-bold text-secondary">Account Restricted</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Your account is currently inactive or blocked. Please contact BznessHub support.
        </p>
        <Button asChild className="mt-5">
          <Link href="/login">Back to Login</Link>
        </Button>
      </div>
    );
  }

  const hasRole = !requiredRole || user.role === requiredRole || user.roles.includes(requiredRole);
  if (!hasRole) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <ShieldAlert className="mx-auto size-10 text-destructive" />
        <h1 className="mt-4 text-xl font-bold text-secondary">Unauthorized Access</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Your authenticated role (<strong>{user.role}</strong>) does not have permission to view this dashboard.
        </p>
        <div className="mt-5 flex justify-center gap-3">
          <Button asChild>
            <Link href={dashboardHomeForRole(user.role)}>Go to My Dashboard</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/">Marketplace Home</Link>
          </Button>
        </div>
      </div>
    );
  }

  if (requireApprovedVendor && (!vendor || vendor.approvalStatus !== "approved" || vendor.accountStatus !== "active")) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <ShieldAlert className="mx-auto size-10 text-warning" />
        <h1 className="mt-4 text-xl font-bold text-secondary">Vendor Approval Required</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {vendor
            ? `Your store "${vendor.storeName}" is currently "${vendor.approvalStatus}". Authorized vendor tools unlock only after admin approval.`
            : "Complete your vendor KYC verification to access Vendor Central."}
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Button asChild>
            <Link href="/vendor/kyc">View KYC Status</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/">Marketplace Home</Link>
          </Button>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
