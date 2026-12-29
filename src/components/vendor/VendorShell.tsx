"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  FileCheck2,
  IndianRupee,
  LayoutDashboard,
  LogOut,
  Package,
  ShieldAlert,
  ShoppingBag,
  Store,
  UserCheck,
} from "lucide-react";
import { toast } from "sonner";
import { useAppDispatch, useAuth } from "@/hooks";
import { vendorService } from "@/services/vendor.service";
import { logoutUser } from "@/store/slices/authSlice";
import type { Vendor } from "@/types";
import { cn } from "@/lib/utils";
import { BrandLogo } from "@/components/common/BrandLogo";
import { LoadingSkeleton } from "@/components/common/States";
import { Button } from "@/components/ui/button";

const VENDOR_NAV = [
  { href: "/vendor", label: "Analytics", icon: LayoutDashboard, exact: true },
  { href: "/vendor/products", label: "Products & SKUs", icon: Package },
  { href: "/vendor/orders", label: "Orders & Shipping", icon: ShoppingBag },
  { href: "/vendor/earnings", label: "Earnings & Settlements", icon: IndianRupee },
  { href: "/vendor/reports", label: "Sales Reports", icon: BarChart3 },
  { href: "/vendor/store", label: "Store Management", icon: Store },
  { href: "/vendor/profile", label: "Profile & Bank", icon: UserCheck },
  { href: "/vendor/kyc", label: "KYC Status", icon: FileCheck2 },
];

export function VendorShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { user, initialized } = useAuth();
  const [vendor, setVendor] = useState<Vendor | null | undefined>(undefined);

  useEffect(() => {
    if (!initialized) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    void vendorService.getMyVendorProfile().then(setVendor);
  }, [initialized, user, router]);

  const handleLogout = async () => {
    await dispatch(logoutUser());
    toast.success("Signed out");
    router.push("/login");
  };

  if (!initialized || !user || vendor === undefined) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12">
        <LoadingSkeleton rows={5} />
      </div>
    );
  }

  const hasVendorRole = user.role === "vendor" || user.roles.includes("vendor");
  const isAccountActive = !user.isBlocked && user.isActive !== false && user.status === "active";
  const isApprovedVendor = Boolean(
    hasVendorRole && isAccountActive && (!vendor || (vendor.approvalStatus === "approved" && vendor.accountStatus === "active")),
  );
  const canViewRoute = isAccountActive && ((pathname === "/vendor/kyc" && (hasVendorRole || user.role === "customer")) || isApprovedVendor);

  if (!hasVendorRole && pathname !== "/vendor/kyc") {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <ShieldAlert className="mx-auto size-10 text-destructive" />
        <h1 className="mt-4 text-xl font-bold text-secondary">Unauthorized Access</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Your role (<strong>{user.role}</strong>) does not have permission to access Vendor Dashboard.
        </p>
        <Button asChild className="mt-5">
          <Link href={user.role === "admin" ? "/admin/dashboard" : "/customer/dashboard"}>
            Go to My Dashboard
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted/30 lg:grid lg:grid-cols-[250px_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-screen flex-col border-r bg-secondary p-4 text-white lg:flex">
        <BrandLogo href="/vendor" tone="light" className="px-2" />
        <p className="mt-1 px-2 text-[11px] font-bold tracking-wider text-primary uppercase">
          Vendor Central
        </p>
        <nav className="mt-6 flex flex-1 flex-col gap-1 overflow-y-auto">
          {VENDOR_NAV.map((item) => {
            const active = item.exact
              ? pathname === item.href
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition",
                  active
                    ? "bg-primary text-white shadow-sm"
                    : "text-white/75 hover:bg-white/10 hover:text-white",
                )}
              >
                <item.icon className="size-4 shrink-0" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-white/10 pt-3">
          <Link href="/" className="block rounded-lg px-3 py-2 text-xs text-white/75 hover:bg-white/10">
            ← Marketplace Storefront
          </Link>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs text-white/75 hover:bg-white/10"
          >
            <LogOut className="size-3.5" /> Sign Out
          </button>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b bg-card px-4 py-3 lg:px-8">
          <div className="flex items-center gap-3">
            <BrandLogo href="/vendor" tone="dark" className="lg:hidden" />
            <span className="hidden text-sm font-semibold text-secondary lg:inline">
              {vendor?.storeName ?? "Vendor Onboarding"}
            </span>
          </div>
          <div className="flex items-center gap-3 text-xs">
            <Link href="/" className="font-medium text-primary hover:underline">
              Marketplace
            </Link>
            <Button size="sm" variant="outline" onClick={() => void handleLogout()}>
              Sign Out
            </Button>
          </div>
        </header>

        <nav className="flex gap-1 overflow-x-auto border-b bg-card px-3 py-2 lg:hidden">
          {VENDOR_NAV.map((item) => {
            const active = item.exact
              ? pathname === item.href
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap",
                  active ? "bg-primary text-white" : "text-secondary hover:bg-muted",
                )}
              >
                <item.icon className="size-3.5" /> {item.label}
              </Link>
            );
          })}
        </nav>

        <main className="mx-auto max-w-6xl px-4 py-6 lg:px-8 lg:py-8">
          {canViewRoute ? (
            children
          ) : (
            <div className="mx-auto max-w-lg rounded-2xl border bg-card p-8 text-center shadow-card">
              <ShieldAlert className="mx-auto size-10 text-warning" />
              <h1 className="mt-4 text-xl font-bold text-secondary">Vendor Activation Required</h1>
              <p className="mt-2 text-sm text-muted-foreground">
                {vendor
                  ? `Store "${vendor.storeName}" is currently "${vendor.approvalStatus}". Authorized vendor features require backend admin approval and active status.`
                  : "Complete your vendor registration & KYC verification to access store, product, and order tools."}
              </p>
              <Button asChild className="mt-5">
                <Link href="/vendor/kyc">Open KYC & Onboarding</Link>
              </Button>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
