"use client";

import { useEffect, useState } from "react";
import { Bell, CheckCircle2, Clock, IndianRupee, Package, ShoppingBag, TrendingUp, Wallet } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { toast } from "sonner";
import { vendorService, type VendorDashboardResponse } from "@/services/vendor.service";
import type { VendorNotification } from "@/types";
import { errMsg, fmtDateTime, inr } from "@/utils/format";
import { LoadingSkeleton, PageHeader, StatCard } from "@/components/common/States";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";

const CHART_DATA = [
  { month: "Jul", revenue: 42000 },
  { month: "Aug", revenue: 58000 },
  { month: "Sep", revenue: 51000 },
  { month: "Oct", revenue: 74000 },
  { month: "Nov", revenue: 89000 },
  { month: "Dec", revenue: 112000 },
];

export default function VendorAnalyticsPage() {
  const [dashboard, setDashboard] = useState<VendorDashboardResponse | null>(null);
  const [notifications, setNotifications] = useState<VendorNotification[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const [dash, notifs] = await Promise.all([
        vendorService.getDashboard(),
        vendorService.getNotifications().catch(() => []),
      ]);
      setDashboard(dash);
      setNotifications(notifs);
    } catch (error) {
      toast.error(errMsg(error));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const markAllRead = async () => {
    try {
      await vendorService.markNotificationsRead({ markAll: true });
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      toast.success("Notifications marked as read");
    } catch (error) {
      toast.error(errMsg(error));
    }
  };

  if (loading) return <LoadingSkeleton rows={5} />;

  const m = dashboard?.metrics;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Vendor Dashboard"
        description={`Store code: ${dashboard?.vendor.vendorCode ?? "—"} · Live products, orders, earnings & notifications`}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Package} label="Total Products" value={m?.totalProducts ?? 0} hint={`${m?.activeProducts ?? 0} active · ${m?.pendingProducts ?? 0} pending`} accent="secondary" />
        <StatCard icon={ShoppingBag} label="Total Orders" value={m?.totalOrders ?? 0} hint={`${m?.pendingOrders ?? 0} pending · ${m?.completedOrders ?? 0} delivered`} accent="primary" />
        <StatCard icon={IndianRupee} label="Total Sales" value={inr(m?.totalSalesPaise ?? 0)} accent="success" />
        <StatCard icon={Wallet} label="Vendor Earnings" value={inr(m?.vendorEarningsPaise ?? 0)} accent="success" />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard icon={TrendingUp} label="Pending Settlements" value={inr(m?.pendingSettlementsPaise ?? 0)} accent="warning" />
        <StatCard icon={Clock} label="Pending Products" value={m?.pendingProducts ?? 0} accent="warning" />
        <StatCard icon={CheckCircle2} label="Completed Orders" value={m?.completedOrders ?? 0} accent="success" />
      </div>

      <section className="rounded-xl border bg-card p-5 shadow-card">
        <h2 className="mb-4 font-bold text-secondary">Monthly Sales Trend (₹)</h2>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={CHART_DATA}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="month" fontSize={12} />
              <YAxis fontSize={12} />
              <Tooltip />
              <Bar dataKey="revenue" fill="#FF001E" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border bg-card p-5 shadow-card">
          <h2 className="mb-3 font-bold text-secondary">Recent Sub-Orders</h2>
          <div className="divide-y">
            {(dashboard?.recentOrders ?? []).length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">No orders assigned yet.</p>
            ) : (
              (dashboard?.recentOrders ?? []).map((sub) => (
                <div key={sub.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                  <div>
                    <p className="font-semibold text-secondary">{sub.subOrderNumber}</p>
                    <p className="text-xs text-muted-foreground">{sub.items.map((i) => i.productName).join(", ")}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <StatusBadge status={sub.status} />
                    <span className="font-bold text-secondary">{inr(sub.totalPaise)}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="rounded-xl border bg-card p-5 shadow-card">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="inline-flex items-center gap-2 font-bold text-secondary">
              <Bell className="size-4 text-primary" /> Notifications
            </h2>
            {notifications.some((n) => !n.isRead) ? (
              <Button size="sm" variant="outline" onClick={() => void markAllRead()}>
                Mark all read
              </Button>
            ) : null}
          </div>
          <div className="divide-y">
            {notifications.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">No notifications yet.</p>
            ) : (
              notifications.slice(0, 6).map((n) => (
                <div key={n.id} className={`py-3 text-sm ${n.isRead ? "opacity-75" : ""}`}>
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold text-secondary">{n.title}</p>
                    <span className="text-[11px] text-muted-foreground">{fmtDateTime(n.createdAt)}</span>
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">{n.message}</p>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
