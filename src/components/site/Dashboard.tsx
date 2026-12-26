"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  Boxes,
  ClipboardCheck,
  ClipboardList,
  Gift,
  IndianRupee,
  LayoutDashboard,
  PackageCheck,
  ReceiptText,
  ShoppingBag,
  Store,
  WalletCards,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { fmtDateTime, inr, label } from "@/lib/format";
import type { Payment } from "@/lib/account";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Logo, StatusBadge } from "./bits";
import { NotificationBell } from "./NotificationBell";
import { AccountMenu } from "./SiteLayout";

export type NavItem = { to: string; label: string; icon: LucideIcon; exact?: boolean };

export const sellerDashboardNav: NavItem[] = [
  { to: "/seller", label: "Overview", icon: LayoutDashboard, exact: true },
  { to: "/seller/application", label: "Application", icon: ClipboardList },
  { to: "/seller/store", label: "Store", icon: Store },
  { to: "/seller/kyc", label: "KYC", icon: ReceiptText },
  { to: "/seller/membership", label: "Membership", icon: WalletCards },
  { to: "/seller/products", label: "Products", icon: PackageCheck },
  { to: "/seller/orders", label: "Orders", icon: ShoppingBag },
  { to: "/seller/reports", label: "Reports", icon: IndianRupee },
  { to: "/notifications", label: "Notifications", icon: Bell },
];

export const adminDashboardNav: NavItem[] = [
  { to: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
  { to: "/admin/applications", label: "Applications", icon: ClipboardCheck },
  { to: "/admin/sellers", label: "Sellers", icon: Store },
  { to: "/admin/kyc", label: "KYC", icon: ReceiptText },
  { to: "/admin/membership", label: "Membership", icon: WalletCards },
  { to: "/admin/products", label: "Products", icon: PackageCheck },
  { to: "/admin/orders", label: "Orders", icon: ShoppingBag },
  { to: "/admin/reports", label: "Reports", icon: Boxes },
  { to: "/admin/referrals", label: "Referral Management", icon: Gift },
  { to: "/notifications", label: "Notifications", icon: Bell },
];

/** Shared frame for the seller and admin areas. Each variant has its own look. */
export function DashboardShell({
  variant,
  nav,
  banner,
  children,
}: {
  variant: "seller" | "admin";
  nav: NavItem[];
  banner?: ReactNode;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const admin = variant === "admin";
  const itemBase = "flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors";
  const links = nav.map((n) => {
    const active = n.exact ? pathname === n.to : pathname === n.to || pathname.startsWith(`${n.to}/`);
    return (
      <Link
        key={n.label}
        href={n.to}
        className={cn(
          itemBase,
          admin
            ? "text-primary-foreground/70 hover:bg-primary-foreground/10 hover:text-primary-foreground"
            : "text-muted-foreground hover:bg-muted hover:text-foreground",
          active && (admin ? "bg-brand !text-brand-foreground hover:bg-brand" : "bg-primary !text-primary-foreground hover:bg-primary"),
        )}
      >
        <n.icon className="size-4 shrink-0" />
        {n.label}
      </Link>
    );
  });
  return (
    <div className={cn("min-h-screen lg:grid lg:grid-cols-[240px_minmax(0,1fr)]", admin ? "bg-muted/60" : "bg-background")}>
      <aside
        className={cn(
          "sticky top-0 hidden h-screen flex-col gap-1 overflow-y-auto p-4 lg:flex",
          admin ? "bg-primary text-primary-foreground" : "border-r bg-card",
        )}
      >
        <Logo className="mb-1 px-2" />
        <p className={cn("mb-4 px-2 text-xs font-semibold tracking-wider uppercase", admin ? "text-brand" : "text-muted-foreground")}>
          {admin ? "Super Admin" : "Seller Central"}
        </p>
        {links}
      </aside>
      <div className="min-w-0">
        <header
          className={cn(
            "sticky top-0 z-30 flex items-center gap-3 px-4 py-2.5",
            admin ? "border-b bg-card" : "bg-primary text-primary-foreground",
          )}
        >
          <Logo className="lg:hidden" />
          <p className="hidden text-sm font-semibold lg:block">{admin ? "Marketplace control" : "Your store"}</p>
          <div className="ml-auto flex items-center gap-1">
            <Link href="/" className="hidden items-center gap-1.5 rounded-md px-2 py-1.5 text-sm font-medium hover:bg-foreground/10 sm:flex">
              <Store className="size-4" /> Marketplace
            </Link>
            <NotificationBell />
            <AccountMenu />
          </div>
        </header>
        <nav
          className={cn(
            "flex gap-1 overflow-x-auto px-3 py-2 lg:hidden",
            admin ? "bg-primary text-primary-foreground" : "border-b bg-card",
          )}
        >
          {links}
        </nav>
        {banner}
        <main className="mx-auto max-w-6xl px-4 py-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}

export type Column<T> = { head: string; cell: (row: T) => ReactNode; className?: string };

/** A responsive table card with loading and empty states. */
export function SimpleTable<T>({
  rows,
  columns,
  rowKey,
  empty,
}: {
  rows: T[] | undefined;
  columns: Column<T>[];
  rowKey: (row: T) => string;
  empty: ReactNode;
}) {
  if (!rows) return <Skeleton className="h-48 w-full" />;
  if (!rows.length) return <>{empty}</>;
  return (
    <div className="overflow-x-auto rounded-xl border bg-card shadow-card">
      <Table>
        <TableHeader>
          <TableRow>
            {columns.map((c) => (
              <TableHead key={c.head} className={cn("whitespace-nowrap", c.className)}>
                {c.head}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((r) => (
            <TableRow key={rowKey(r)}>
              {columns.map((c) => (
                <TableCell key={c.head} className={c.className}>
                  {c.cell(r)}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

export function Panel({ title, action, children, className }: { title: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-xl border bg-card p-5 shadow-card", className)}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function Detail({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted-foreground">{name}</dt>
      <dd className="mt-0.5 text-sm font-medium break-words">{children || "—"}</dd>
    </div>
  );
}

const METHOD: Record<string, string> = { razorpay: "Razorpay", manual: "Recorded by admin", cod: "Cash on delivery" };
export const methodName = (m: string) => METHOD[m] ?? label(m);

/** Shows the receipt for a verified payment. */
export function ReceiptButton({ payment, payer }: { payment: Payment; payer?: string }) {
  if (payment.status !== "paid") return <span className="text-xs text-muted-foreground">—</span>;
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          Receipt
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Payment receipt</DialogTitle>
        </DialogHeader>
        <div className="rounded-lg border p-4">
          <div className="flex items-start justify-between gap-3 border-b pb-3">
            <div>
              <p className="font-bold">Bznesshub</p>
              <p className="text-xs text-muted-foreground">Receipt {payment.receipt_number ?? "—"}</p>
            </div>
            <StatusBadge status="paid" />
          </div>
          <dl className="mt-3 grid grid-cols-2 gap-3">
            {payer ? <Detail name="Paid by">{payer}</Detail> : null}
            <Detail name="For">{payment.purpose === "membership" ? "Seller membership" : "Order"}</Detail>
            <Detail name="Amount">{inr(payment.amount_paise)}</Detail>
            <Detail name="Method">{methodName(payment.method)}</Detail>
            <Detail name="Paid on">{fmtDateTime(payment.paid_at)}</Detail>
            <Detail name="Transaction ID">{payment.provider_payment_id ?? payment.id}</Detail>
            {payment.notes ? <Detail name="Note">{payment.notes}</Detail> : null}
          </dl>
        </div>
        <Button variant="outline" onClick={() => window.print()}>
          Print
        </Button>
      </DialogContent>
    </Dialog>
  );
}
