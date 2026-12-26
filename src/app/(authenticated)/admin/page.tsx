"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Boxes, IndianRupee, Package, ShoppingBag, Store, Users } from "lucide-react";
import { fmtDate, inr } from "@/lib/format";
import { PageTitle, ProductThumbnail, StatCard, StatusBadge } from "@/components/site/bits";
import { Panel } from "@/components/site/Dashboard";
import { Button } from "@/components/ui/button";
import { getDemoSellerApplicationStatus } from "@/lib/demo-session";
import { getDemoProducts } from "@/lib/demo-products";
import { getDemoOrders } from "@/lib/demo-orders";

type AdminRecentOrder = {
  id: string;
  order_number: string;
  status: string;
  total_paise: number;
  created_at: string;
  items: { id: string; product_name: string; product_image: string | null }[];
};

export default function AdminOverviewPage() {
  const { data } = useQuery({
    queryKey: ["admin-report-overview"],
    queryFn: async () => {
      const products = getDemoProducts();
      const orders = getDemoOrders();
      const sellers = new Set(products.map((product) => product.seller_id));
      const applicationStatus = getDemoSellerApplicationStatus();
      return {
        stats: {
          customers: new Set(orders.map((order) => order.user_id)).size,
          sellers: sellers.size,
          pending_applications: applicationStatus === "pending" || applicationStatus === "under_review" ? 1 : 0,
          pending_products: products.filter((product) => product.status === "pending").length,
          approved_sellers: sellers.size,
          products: products.length,
          orders: orders.length,
          order_revenue: orders.reduce((sum, order) => sum + order.total_paise, 0),
          membership_revenue: 0,
        },
      };
    },
  });
  const { data: recentOrders } = useQuery<AdminRecentOrder[]>({
    queryKey: ["admin-recent-orders"],
    queryFn: async () =>
      getDemoOrders()
        .slice(0, 5)
        .map((order) => ({
          id: order.id,
          order_number: order.order_number,
          status: order.status,
          total_paise: order.total_paise,
          created_at: order.created_at,
          items: order.items.map((item) => ({
            id: item.id,
            product_name: item.product_name,
            product_image: item.product_image,
          })),
        })),
  });
  const stats = data?.stats;
  return (
    <>
      <PageTitle title="Platform overview" text="Marketplace performance and moderation queues." />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Users} name="Customers" value={stats?.["customers"] ?? 0} />
        <StatCard icon={Store} name="Sellers" value={stats?.["sellers"] ?? 0} />
        <StatCard icon={Package} name="Pending products" value={stats?.["pending_products"] ?? 0} />
        <StatCard icon={ShoppingBag} name="Orders" value={stats?.["orders"] ?? 0} />
        <StatCard icon={Boxes} name="Pending applications" value={stats?.["pending_applications"] ?? 0} />
        <StatCard icon={IndianRupee} name="Order revenue" value={inr(stats?.["order_revenue"] ?? 0)} />
        <StatCard icon={IndianRupee} name="Membership revenue" value={inr(stats?.["membership_revenue"] ?? 0)} />
      </div>
      <div className="mt-6 grid gap-4 md:grid-cols-3">
        <Panel title="Seller applications">
          <p className="text-2xl font-bold">{stats?.["pending_applications"] ?? 0}</p>
          <Button asChild size="sm" className="mt-4">
            <Link href="/admin/applications">Review</Link>
          </Button>
        </Panel>
        <Panel title="Products">
          <p className="text-2xl font-bold">{stats?.["pending_products"] ?? 0}</p>
          <Button asChild size="sm" className="mt-4">
            <Link href="/admin/products">Review</Link>
          </Button>
        </Panel>
        <Panel title="Orders">
          <p className="text-2xl font-bold">{stats?.["orders"] ?? 0}</p>
          <Button asChild size="sm" className="mt-4">
            <Link href="/admin/orders">Manage</Link>
          </Button>
        </Panel>
      </div>
      <section className="mt-6">
        <Panel
          title="Recent orders"
          action={
            <Button asChild size="sm" variant="outline">
              <Link href="/admin/orders">View all</Link>
            </Button>
          }
        >
          {!recentOrders ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Loading recent orders…</p>
          ) : recentOrders.length ? (
            <ul className="divide-y">
              {recentOrders.map((order) => {
                const firstItem = order.items[0];
                return (
                  <li key={order.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                    <ProductThumbnail
                      src={firstItem?.product_image}
                      alt={firstItem?.product_name ?? ""}
                      className="size-12 rounded-lg"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">Order {order.order_number}</p>
                      <p className="mt-0.5 truncate text-xs text-muted-foreground">
                        {firstItem?.product_name ?? "No items"}
                        {order.items.length > 1 ? ` + ${order.items.length - 1} more` : ""} · {fmtDate(order.created_at)}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <StatusBadge status={order.status} />
                      <span className="text-xs font-semibold">{inr(order.total_paise)}</span>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="py-6 text-center text-sm text-muted-foreground">Recent orders will appear here.</p>
          )}
        </Panel>
      </section>
    </>
  );
}
