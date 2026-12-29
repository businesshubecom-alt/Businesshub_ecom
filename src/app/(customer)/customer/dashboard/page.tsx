"use client";

import Link from "next/link";
import { Crown, Gift, Heart, Package, ShoppingBag, User, Wallet } from "lucide-react";
import { useAuth } from "@/hooks";
import { RoleGuard } from "@/components/common/RoleGuard";
import { PageHeader, StatCard } from "@/components/common/States";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";

export default function CustomerDashboardPage() {
  const { user, wishlistIds } = useAuth();

  return (
    <RoleGuard requiredRole="customer">
      <div className="mx-auto max-w-7xl px-4 py-8">
        <PageHeader
          title={`Welcome, ${user?.fullName ?? "Customer"}`}
          description="Your BznessHub Customer Dashboard — orders, profile, membership, referrals & wallet"
          actions={
            user ? <StatusBadge status={user.status} text={user.membershipActive ? "Prime Member" : "Active Customer"} /> : null
          }
        />

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard icon={User} label="Account Role" value="Customer" hint={user?.email ?? ""} accent="secondary" />
          <StatCard icon={Heart} label="Wishlist Items" value={wishlistIds.length} accent="primary" />
          <StatCard icon={Crown} label="Membership" value={user?.membershipActive ? "Active" : "Standard"} accent="success" />
          <StatCard icon={Gift} label="Referral Code" value={user?.referralCode || "BZH-USER"} accent="warning" />
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { title: "My Orders & Tracking", desc: "Track multi-vendor shipments and returns", href: "/account/orders", icon: Package },
            { title: "Profile & Addresses", desc: "Update personal info and delivery addresses", href: "/account", icon: User },
            { title: "Segregated Wallet", desc: "View 6 wallet buckets, add money, request withdrawals", href: "/account/wallet", icon: Wallet },
            { title: "Membership Plans", desc: "Compare plans and manage partner benefits", href: "/account/membership", icon: Crown },
            { title: "Referral Network", desc: "Share your code and inspect 3-level genealogy", href: "/account/referrals", icon: Gift },
            { title: "Browse Marketplace", desc: "Compare multi-vendor offers across all categories", href: "/products", icon: ShoppingBag },
          ].map((card) => (
            <div key={card.href} className="flex flex-col justify-between rounded-xl border bg-card p-5 shadow-card">
              <div>
                <card.icon className="size-6 text-primary" />
                <h2 className="mt-3 font-bold text-secondary">{card.title}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{card.desc}</p>
              </div>
              <Button asChild variant="outline" size="sm" className="mt-4 w-fit">
                <Link href={card.href}>Open</Link>
              </Button>
            </div>
          ))}
        </div>
      </div>
    </RoleGuard>
  );
}
