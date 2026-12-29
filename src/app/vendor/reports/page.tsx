"use client";

import { useEffect, useState } from "react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { orderService } from "@/services/order.service";
import { vendorService } from "@/services/vendor.service";
import type { VendorSubOrder } from "@/types";
import { inr } from "@/utils/format";
import { LoadingSkeleton, PageHeader } from "@/components/common/States";

const TREND = [
  { day: "Mon", orders: 5, sales: 14200 },
  { day: "Tue", orders: 8, sales: 22900 },
  { day: "Wed", orders: 6, sales: 17800 },
  { day: "Thu", orders: 11, sales: 31400 },
  { day: "Fri", orders: 9, sales: 26500 },
  { day: "Sat", orders: 14, sales: 41200 },
  { day: "Sun", orders: 12, sales: 35600 },
];

export default function VendorReportsPage() {
  const [orders, setOrders] = useState<VendorSubOrder[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void vendorService.getMyVendorProfile().then(async (v) => {
      if (v) setOrders(await orderService.listVendorSubOrders(v.id));
      setLoading(false);
    });
  }, []);

  if (loading) return <LoadingSkeleton rows={4} />;

  return (
    <div className="space-y-6">
      <PageHeader title="Vendor Sales Reports" description="Weekly order velocity and SKU revenue analytics" />

      <section className="rounded-xl border bg-card p-5 shadow-card">
        <h2 className="mb-4 font-bold text-secondary">7-Day Sales Performance (₹)</h2>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={TREND}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="day" fontSize={12} />
              <YAxis fontSize={12} />
              <Tooltip />
              <Line type="monotone" dataKey="sales" stroke="#E84B3C" strokeWidth={2.5} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="rounded-xl border bg-card p-5 shadow-card">
        <h2 className="mb-3 font-bold text-secondary">Sub-Order Breakdown</h2>
        <div className="space-y-2 text-sm">
          {orders.map((o) => (
            <div key={o.id} className="flex justify-between rounded-lg bg-muted/40 px-3 py-2">
              <span>{o.subOrderNumber}</span>
              <span className="font-bold text-secondary">{inr(o.totalPaise)}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
