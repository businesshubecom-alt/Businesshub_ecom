"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  ChevronDown,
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
import { isVendorApprovedAndActive, normalizeVendorAccountStatus } from "@/lib/vendor-auth";
import { vendorService } from "@/services/vendor.service";
import { logoutUser } from "@/store/slices/authSlice";
import type { Vendor } from "@/types";
import { cn } from "@/lib/utils";
import { BrandLogo } from "@/components/common/BrandLogo";
import { LoadingSkeleton } from "@/components/common/States";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";

const PUBLIC_VENDOR_PATHS = ["/vendor/login", "/vendor/register"];
const ONBOARDING_VENDOR_PATHS = ["/vendor/kyc", "/vendor/kyc-status"];

const VENDOR_NAV = [
  { href: "/vendor", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/vendor/orders", label: "Orders & Shipping", icon: ShoppingBag },
  { href: "/vendor/earnings", label: "Earnings & Settlements", icon: IndianRupee },
  { href: "/vendor/reports", label: "Sales Reports", icon: BarChart3 },
  { href: "/vendor/store", label: "Store Management", icon: Store },
  { href: "/vendor/profile", label: "Profile & Bank", icon: UserCheck },
  { href: "/vendor/kyc", label: "KYC Submission", icon: FileCheck2 },
  { href: "/vendor/kyc-status", label: "KYC Status", icon: FileCheck2 },
];

const PRODUCT_SUBNAV = [
  { href: "/vendor/products/new", label: "Add Product", exact: true },
  { href: "/vendor/products", label: "Manage Products", exact: true },
  { href: "/vendor/products/pending", label: "Pending Products", exact: true },
  { href: "/vendor/reviews/pending", label: "Pending Reviews", exact: true },
  { href: "/vendor/reviews", label: "Manage Reviews", exact: true },
];

export function VendorShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { user, initialized } = useAuth();
  const [vendor, setVendor] = useState<Vendor | null | undefined>(undefined);
  const isProductsSection = pathname.startsWith("/vendor/products") || pathname.startsWith("/vendor/reviews");
  const [productsMenuOpen, setProductsMenuOpen] = useState(true);

  useEffect(() => {
    if (isProductsSection) setProductsMenuOpen(true);
  }, [isProductsSection]);

  const isPublicVendorRoute = PUBLIC_VENDOR_PATHS.includes(pathname);
  const isOnboardingRoute = ONBOARDING_VENDOR_PATHS.includes(pathname);

  useEffect(() => {
    if (isPublicVendorRoute || !initialized) return;
    if (!user) {
      const next = pathname ? `?next=${encodeURIComponent(pathname)}` : "";
      router.replace(`/vendor/login${next}`);
      return;
    }
    let active = true;
    void vendorService
      .getMyVendorProfile()
      .then((v) => {
        if (active) setVendor(v);
      })
      .catch(() => {
        if (active) setVendor(null);
      });
    return () => {
      active = false;
    };
  }, [initialized, user, router, isPublicVendorRoute, pathname]);

  if (isPublicVendorRoute) {
    return <>{children}</>;
  }

  const handleLogout = async () => {
    await dispatch(logoutUser());
    toast.success("Signed out");
    router.push("/vendor/login");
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

  if (!hasVendorRole && !isOnboardingRoute) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <ShieldAlert className="mx-auto size-10 text-destructive" />
        <h1 className="mt-4 text-xl font-bold text-secondary">Unauthorized Access</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Your role (<strong>{user.role}</strong>) does not have permission to access Vendor Central.
        </p>
        <Button asChild className="mt-5">
          <Link href={user.role === "admin" ? "/admin/dashboard" : "/customer/dashboard"}>
            Go to My Dashboard
          </Link>
        </Button>
      </div>
    );
  }

  const vendorStatus = vendor
    ? normalizeVendorAccountStatus(vendor as unknown as Record<string, unknown>)
    : "pending_kyc";
  const isApproved = Boolean(
    vendor && isVendorApprovedAndActive(vendor as unknown as Record<string, unknown>),
  );
  const canViewRoute = isAccountActive && (isOnboardingRoute || (hasVendorRole && isApproved));

  return (
    <div className="min-h-screen bg-muted/30 lg:grid lg:grid-cols-[250px_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-screen flex-col border-r bg-secondary p-4 text-white lg:flex">
        <BrandLogo href="/vendor" tone="light" className="px-2" />
        <p className="mt-1 px-2 text-[11px] font-bold tracking-wider text-primary uppercase">
          Vendor Central
        </p>
        <nav className="mt-6 flex flex-1 flex-col gap-1 overflow-y-auto">
          <Link
            href="/vendor"
            className={cn(
              "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition",
              pathname === "/vendor" || pathname === "/vendor/dashboard"
                ? "bg-primary text-white shadow-sm"
                : "text-white/75 hover:bg-white/10 hover:text-white",
            )}
          >
            <LayoutDashboard className="size-4 shrink-0" />
            Dashboard
          </Link>

          <div className="space-y-0.5">
            <button
              type="button"
              onClick={() => setProductsMenuOpen((prev) => !prev)}
              className={cn(
                "flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition",
                isProductsSection
                  ? "bg-white/10 text-white"
                  : "text-white/75 hover:bg-white/10 hover:text-white",
              )}
            >
              <span className="flex items-center gap-2.5">
                <Package className="size-4 shrink-0 text-primary" />
                Products
              </span>
              <ChevronDown
                className={cn(
                  "size-4 transition-transform",
                  productsMenuOpen ? "rotate-180" : "",
                )}
              />
            </button>
            {productsMenuOpen ? (
              <div className="ml-4 space-y-0.5 border-l border-white/15 pl-3">
                {PRODUCT_SUBNAV.map((sub) => {
                  const subActive = sub.exact
                    ? pathname === sub.href
                    : pathname === sub.href || pathname.startsWith(`${sub.href}/`);
                  return (
                    <Link
                      key={sub.href}
                      href={sub.href}
                      className={cn(
                        "block rounded-md px-2.5 py-1.5 text-xs font-medium transition",
                        subActive
                          ? "bg-primary text-white"
                          : "text-white/70 hover:bg-white/10 hover:text-white",
                      )}
                    >
                      {sub.label}
                    </Link>
                  );
                })}
              </div>
            ) : null}
          </div>

            {
              VENDOR_NAV.filter((item) => item.href !== "/vendor").map((item) => {
                const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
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
              })
            }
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
            <StatusBadge status={vendorStatus} />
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
              ? pathname === item.href || (item.href === "/vendor" && pathname === "/vendor/dashboard")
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
              <h1 className="mt-4 text-xl font-bold text-secondary">
                {vendorStatus === "suspended"
                  ? "Vendor Account Suspended"
                  : vendorStatus === "under_review"
                    ? "KYC Under Admin Review"
                    : vendorStatus === "rejected"
                      ? "KYC Application Rejected"
                      : "Vendor KYC Approval Required"}
              </h1>
              <p className="mt-2 text-sm text-muted-foreground">
                {vendor
                  ? vendor.rejectionReason && vendorStatus === "rejected"
                    ? `Rejected: ${vendor.rejectionReason}`
                    : `Store "${vendor.storeName}" is currently "${vendorStatus}". Full dashboard tools unlock after Admin approval.`
                  : "Complete your vendor KYC verification to access store, product, and order tools."}
              </p>
              <div className="mt-5 flex justify-center gap-3">
                <Button asChild>
                  <Link href={vendorStatus === "pending_kyc" || vendorStatus === "rejected" ? "/vendor/kyc" : "/vendor/kyc-status"}>
                    {vendorStatus === "pending_kyc"
                      ? "Submit KYC Now"
                      : vendorStatus === "rejected"
                        ? "Resubmit KYC"
                        : "View KYC Status"}
                  </Link>
                </Button>
                <Button asChild variant="outline">
                  <Link href="/vendor/kyc-status">Account Status</Link>
                </Button>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
