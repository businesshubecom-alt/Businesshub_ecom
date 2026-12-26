"use client";

import { useQuery } from "@tanstack/react-query";
import { IndianRupee, Package, ShoppingBag, Boxes } from "lucide-react";
import { inr } from "@/lib/format";
import { useMe } from "@/lib/auth";
import { getDemoProducts } from "@/lib/demo-products";
import { getDemoOrders } from "@/lib/demo-orders";
import { PageTitle, StatCard } from "@/components/site/bits";
import { Panel, SimpleTable } from "@/components/site/Dashboard";

export default function SellerReportsPage() {
  const { data: me } = useMe();
  const { data, isLoading } = useQuery({
    queryKey: ["seller-report-full", me?.seller?.id],
    queryFn: async () => {
      const sellerId = me?.seller?.id ?? "demo-seller";
      const products = getDemoProducts().filter(
        (p) => p.seller_id === sellerId || p.seller_id === "demo-seller",
      );
      const items = getDemoOrders().flatMap((order) =>
        order.items.filter((item) => item.seller_id === sellerId || item.seller_id === "demo-seller"),
      );
      const activeItems = items.filter((item) => item.status !== "cancelled");
      const units = activeItems.reduce((sum, item) => sum + item.quantity, 0);
      const revenue = activeItems.reduce((sum, item) => sum + item.line_total_paise, 0);

      const byProductMap = new Map<string, { product_name: string; units: number; revenue: number }>();
      for (const item of activeItems) {
        const prev = byProductMap.get(item.product_name) ?? { product_name: item.product_name, units: 0, revenue: 0 };
        prev.units += item.quantity;
        prev.revenue += item.line_total_paise;
        byProductMap.set(item.product_name, prev);
      }

      return {
        stats: {
          products: products.length,
          approved: products.filter((p) => p.status === "approved" && p.is_active).length,
          pending: products.filter((p) => p.status === "pending").length,
          rejected: products.filter((p) => p.status === "rejected").length,
          orders: new Set(items.map((item) => item.order_id)).size,
          units,
          revenue,
        },
        monthly: [{ month: "Dec 26", units, revenue }],
        best: Array.from(byProductMap.values()),
      };
    },
  });

  return (
    <>
      <PageTitle title="Sales reports" text="Store performance based on order data." />
      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading report…</p>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard icon={Boxes} name="Products" value={data?.stats.products ?? 0} />
            <StatCard icon={Package} name="Approved" value={data?.stats.approved ?? 0} />
            <StatCard icon={ShoppingBag} name="Orders" value={data?.stats.orders ?? 0} />
            <StatCard icon={IndianRupee} name="Revenue" value={inr(data?.stats.revenue ?? 0)} />
          </div>
          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <Panel title="Monthly performance">
              <SimpleTable
                rows={data?.monthly}
                rowKey={(row) => row.month}
                empty={<p className="text-sm text-muted-foreground">No monthly data.</p>}
                columns={[
                  { head: "Month", cell: (row) => row.month },
                  { head: "Units", cell: (row) => row.units },
                  { head: "Revenue", cell: (row) => inr(row.revenue) },
                ]}
              />
            </Panel>
            <Panel title="Best products">
              <SimpleTable
                rows={data?.best}
                rowKey={(row) => row.product_name}
                empty={<p className="text-sm text-muted-foreground">No product sales.</p>}
                columns={[
                  { head: "Product", cell: (row) => row.product_name },
                  { head: "Units", cell: (row) => row.units },
                  { head: "Revenue", cell: (row) => inr(row.revenue) },
                ]}
              />
            </Panel>
          </div>
        </>
      )}
    </>
  );
}
