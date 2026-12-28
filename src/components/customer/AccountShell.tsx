"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Crown, Gift, Heart, MapPin, Package, User, Wallet } from "lucide-react";
import { cn } from "@/lib/utils";

const ACCOUNT_LINKS = [
  { href: "/account", label: "Profile", icon: User, exact: true },
  { href: "/account/addresses", label: "Addresses", icon: MapPin },
  { href: "/account/orders", label: "My Orders", icon: Package },
  { href: "/account/wishlist", label: "Wishlist", icon: Heart },
  { href: "/account/membership", label: "Membership", icon: Crown },
  { href: "/account/referrals", label: "Referrals", icon: Gift },
  { href: "/account/wallet", label: "Wallet", icon: Wallet },
];

export function AccountShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)]">
        <aside className="h-fit rounded-xl border bg-card p-3 shadow-card">
          <p className="px-3 py-2 text-xs font-bold tracking-wider text-muted-foreground uppercase">
            My Account
          </p>
          <nav className="flex gap-1 overflow-x-auto lg:flex-col">
            {ACCOUNT_LINKS.map((item) => {
              const active = item.exact
                ? pathname === item.href
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap transition",
                    active
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "text-secondary hover:bg-muted",
                  )}
                >
                  <item.icon className="size-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </aside>
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
