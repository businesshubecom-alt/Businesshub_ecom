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

  const hasRole = !requiredRole || user.role === requiredRole || user.roles.includes(requiredRole);
  if (!hasRole) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <ShieldAlert className="mx-auto size-10 text-destructive" />
        <h1 className="mt-4 text-xl font-bold text-secondary">Unauthorized access</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Your account role ({user.role}) does not have permission to access this area.
        </p>
        <Button asChild className="mt-5">
          <Link href="/">Return to marketplace</Link>
        </Button>
      </div>
    );
  }

  if (requireApprovedVendor && (!vendor || vendor.approvalStatus !== "approved" || vendor.accountStatus !== "active")) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <ShieldAlert className="mx-auto size-10 text-warning" />
        <h1 className="mt-4 text-xl font-bold text-secondary">Vendor approval required</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {vendor
            ? `Your store "${vendor.storeName}" is currently "${vendor.approvalStatus}". Authorized vendor tools unlock only after admin approval and activation.`
            : "Apply as a vendor and complete KYC verification to access Vendor Central."}
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Button asChild>
            <Link href="/vendor/kyc">View KYC status</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/">Marketplace home</Link>
          </Button>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
