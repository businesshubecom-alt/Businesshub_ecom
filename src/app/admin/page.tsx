"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowDownToLine, Crown, IndianRupee, Package, ShoppingBag, Store, Users } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { adminService, type AdminOverviewStats } from "@/services/admin.service";
import type { MasterOrder } from "@/types";
import { fmtDate, inr } from "@/utils/format";
import { LoadingSkeleton, PageHeader, StatCard } from "@/components/common/States";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";

const SALES_SERIES = [
  { month: "Jul", sales: 184000, membership: 28000 },
  { month: "Aug", sales: 215000, membership: 34000 },
  { month: "Sep", sales: 248000, membership: 41000 },
  { month: "Oct", sales: 294000, membership: 52000 },
  { month: "Nov", sales: 356000, membership: 64000 },
  { month: "Dec", sales: 418000, membership: 79000 },
];

export default function AdminOverviewPage() {
  const [stats, setStats] = useState<AdminOverviewStats | null>(null);
  const [recentOrders, setRecentOrders] = useState<MasterOrder[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void Promise.all([adminService.getOverviewStats(), adminService.listAllOrders()]).then(([s, o]) => {
      setStats(s);
      setRecentOrders(o.slice(0, 5));
      setLoading(false);
    });
  }, []);

  if (loading || !stats) return <LoadingSkeleton rows={6} />;

  return (
    <div className="space-y-6">
      <PageHeader title="Platform Overview" description="Marketplace KPIs, membership revenue, and withdrawal queues" />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Users} label="Total Customers" value={stats.totalCustomers} accent="secondary" />
        <StatCard icon={Store} label="Total Vendors" value={stats.totalVendors} accent="secondary" />
        <StatCard icon={Package} label="Total Products" value={stats.totalProducts} accent="primary" />
        <StatCard icon={ShoppingBag} label="Total Orders" value={stats.totalOrders} accent="primary" />
        <StatCard icon={IndianRupee} label="Total Sales" value={inr(stats.totalSalesPaise)} accent="success" />
        <StatCard icon={Crown} label="Membership Revenue" value={inr(stats.membershipRevenuePaise)} accent="success" />
        <StatCard icon={ArrowDownToLine} label="Pending Withdrawals" value={stats.pendingWithdrawalsCount} accent="warning" />
      </div>

      <section className="rounded-xl border bg-card p-5 shadow-card">
        <h2 className="mb-4 font-bold text-secondary">Marketplace Sales vs Membership Revenue (₹)</h2>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={SALES_SERIES}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="month" fontSize={12} />
              <YAxis fontSize={12} />
              <Tooltip />
              <Bar dataKey="sales" name="Marketplace Sales" fill="#172D4F" radius={[4, 4, 0, 0]} />
              <Bar dataKey="membership" name="Membership Revenue" fill="#E84B3C" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="rounded-xl border bg-card p-5 shadow-card">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-bold text-secondary">Recent Master Orders</h2>
          <Button asChild size="sm" variant="outline">
            <Link href="/admin/orders">Manage Orders</Link>
          </Button>
        </div>
        <div className="divide-y">
          {recentOrders.map((order) => (
            <div key={order.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
              <div>
                <p className="font-semibold text-secondary">{order.orderNumber}</p>
                <p className="text-xs text-muted-foreground">
                  {order.customerName} · {order.subOrders.length} sub-order(s) · {fmtDate(order.createdAt)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={order.paymentStatus} />
                <StatusBadge status={order.status} />
                <span className="font-bold text-secondary">{inr(order.payablePaise)}</span>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
