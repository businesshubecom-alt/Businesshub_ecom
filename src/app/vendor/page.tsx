"use client";

import { useEffect, useState } from "react";
import { IndianRupee, Package, ShoppingBag, TrendingUp } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { orderService } from "@/services/order.service";
import { productService } from "@/services/product.service";
import { vendorService } from "@/services/vendor.service";
import type { Vendor, VendorSettlement, VendorSubOrder } from "@/types";
import { inr } from "@/utils/format";
import { LoadingSkeleton, PageHeader, StatCard } from "@/components/common/States";
import { StatusBadge } from "@/components/common/StatusBadge";

const CHART_DATA = [
  { month: "Jul", revenue: 42000 },
  { month: "Aug", revenue: 58000 },
  { month: "Sep", revenue: 51000 },
  { month: "Oct", revenue: 74000 },
  { month: "Nov", revenue: 89000 },
  { month: "Dec", revenue: 112000 },
];

export default function VendorAnalyticsPage() {
  const [vendor, setVendor] = useState<Vendor | null>(null);
  const [orders, setOrders] = useState<VendorSubOrder[]>([]);
  const [settlements, setSettlements] = useState<VendorSettlement[]>([]);
  const [productCount, setProductCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void vendorService.getMyVendorProfile().then(async (v) => {
      setVendor(v);
      if (v) {
        const [subOrders, setts, prods] = await Promise.all([
          orderService.listVendorSubOrders(v.id),
          vendorService.getSettlements(v.id),
          productService.list({ limit: 100 }),
        ]);
        setOrders(subOrders);
        setSettlements(setts);
        setProductCount(prods.items.filter((p) => p.offers.some((o) => o.vendorId === v.id)).length);
      }
      setLoading(false);
    });
  }, []);

  if (loading) return <LoadingSkeleton rows={5} />;

  const pendingSettlementPaise = settlements
    .filter((s) => s.status === "pending")
    .reduce((sum, s) => sum + s.netAmountPaise, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Vendor Analytics"
        description={`Store code: ${vendor?.vendorCode ?? "—"} · Real-time sub-order & revenue metrics`}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={IndianRupee} label="Total Store Sales" value={inr(vendor?.totalSalesPaise ?? 0)} accent="primary" />
        <StatCard icon={ShoppingBag} label="Sub-Orders" value={orders.length} accent="secondary" />
        <StatCard icon={Package} label="Active Listings" value={productCount} accent="success" />
        <StatCard icon={TrendingUp} label="Pending Settlements" value={inr(pendingSettlementPaise)} accent="warning" />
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
              <Bar dataKey="revenue" fill="#E84B3C" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="rounded-xl border bg-card p-5 shadow-card">
        <h2 className="mb-3 font-bold text-secondary">Recent Sub-Orders</h2>
        <div className="divide-y">
          {orders.map((sub) => (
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
          ))}
        </div>
      </section>
    </div>
  );
}
