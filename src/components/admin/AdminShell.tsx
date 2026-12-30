"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowDownToLine,
  Award,
  BarChart3,
  Crown,
  FolderTree,
  Gift,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Package,
  Percent,
  ShoppingBag,
  Store,
  Users,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { useAppDispatch } from "@/hooks";
import { logoutUser } from "@/store/slices/authSlice";
import { cn } from "@/lib/utils";
import { BrandLogo } from "@/components/common/BrandLogo";
import { RoleGuard } from "@/components/common/RoleGuard";
import { Button } from "@/components/ui/button";

const ADMIN_NAV = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/vendors", label: "Vendors & KYC", icon: Store },
  { href: "/admin/products", label: "Products & Offers", icon: Package },
  { href: "/admin/categories", label: "Categories", icon: FolderTree },
  { href: "/admin/orders", label: "Orders & Refunds", icon: ShoppingBag },
  { href: "/admin/memberships", label: "Memberships", icon: Crown },
  { href: "/admin/referrals", label: "Referrals", icon: Gift },
  { href: "/admin/commissions", label: "Commissions (20%)", icon: Percent },
  { href: "/admin/wallets", label: "Wallets", icon: Wallet },
  { href: "/admin/withdrawals", label: "Withdrawals", icon: ArrowDownToLine },
  { href: "/admin/contests", label: "Daily Prize Contest", icon: Award },
  { href: "/admin/reports", label: "Reports", icon: BarChart3 },
];

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const dispatch = useAppDispatch();

  const handleLogout = async () => {
    await dispatch(logoutUser());
    toast.success("Signed out");
    router.push("/login");
  };

  return (
    <RoleGuard requiredRole="admin">
      <div className="min-h-screen bg-muted/30 lg:grid lg:grid-cols-[256px_minmax(0,1fr)]">
        <aside className="sticky top-0 hidden h-screen flex-col border-r bg-secondary p-4 text-white lg:flex">
          <BrandLogo href="/admin" tone="light" className="px-2" />
          <p className="mt-1 px-2 text-[11px] font-bold tracking-wider text-primary uppercase">
            Super Admin Control
          </p>
          <nav className="mt-5 flex flex-1 flex-col gap-1 overflow-y-auto">
            {ADMIN_NAV.map((item) => {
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
              <BrandLogo href="/admin" tone="dark" className="lg:hidden" />
              <span className="hidden text-sm font-semibold text-secondary lg:inline">
                Platform Operations & Governance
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
            {ADMIN_NAV.map((item) => {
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

          <main className="mx-auto max-w-6xl px-4 py-6 lg:px-8 lg:py-8">{children}</main>
        </div>
      </div>
    </RoleGuard>
  );
}
