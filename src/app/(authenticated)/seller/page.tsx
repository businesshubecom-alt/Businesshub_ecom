"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Boxes, IndianRupee, Package, ShoppingBag } from "lucide-react";
import { inr } from "@/lib/format";
import { useMe } from "@/lib/auth";
import { useEnquiryStatus, useSellerOrders, useSellerProducts } from "@/lib/dashboard";
import { Panel } from "@/components/site/Dashboard";
import { PageTitle, ProductThumbnail, StatCard, StatusBadge } from "@/components/site/bits";
import { currentMembership, useMemberships } from "@/lib/account";
import { Button } from "@/components/ui/button";
import { getDemoProducts } from "@/lib/demo-products";
import { getDemoOrders } from "@/lib/demo-orders";

export default function SellerOverviewPage() {
  const { data: me } = useMe();
  const { data: enquiry } = useEnquiryStatus();
  const { data: products } = useSellerProducts();
  const { data: sellerOrders } = useSellerOrders();
  const { data: memberships } = useMemberships();
  const membership = currentMembership(memberships);
  const report = useQuery({
    queryKey: ["seller-report", me?.seller?.id],
    enabled: !!me?.seller,
    queryFn: async () => {
      const sellerId = me?.seller?.id ?? "demo-seller";
      const sellerProducts = getDemoProducts().filter(
        (product) => product.seller_id === sellerId || product.seller_id === "demo-seller",
      );
      const sellerItems = getDemoOrders().flatMap((order) =>
        order.items.filter((item) => item.seller_id === sellerId || item.seller_id === "demo-seller"),
      );
      return {
        stats: {
          products: sellerProducts.length,
          approved: sellerProducts.filter((product) => product.status === "approved" && product.is_active).length,
          pending: sellerProducts.filter((product) => product.status === "pending").length,
          rejected: sellerProducts.filter((product) => product.status === "rejected").length,
          orders: new Set(sellerItems.map((item) => item.order_id)).size,
          units: sellerItems.reduce((sum, item) => sum + item.quantity, 0),
          revenue: sellerItems
            .filter((item) => item.status !== "cancelled")
            .reduce((sum, item) => sum + item.line_total_paise, 0),
        },
      };
    },
  });

  return (
    <>
      <PageTitle title="Seller overview" text="Monitor your store, products and orders." />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Boxes} name="Products" value={report.data?.stats.products ?? products?.length ?? 0} />
        <StatCard icon={Package} name="Approved" value={report.data?.stats.approved ?? 0} />
        <StatCard icon={ShoppingBag} name="Orders" value={report.data?.stats.orders ?? 0} />
        <StatCard icon={IndianRupee} name="Revenue" value={inr(report.data?.stats.revenue ?? 0)} />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Panel title="Application">
          {enquiry ? (
            <div>
              <StatusBadge status={enquiry.status} />
              {enquiry.rejection_reason ? <p className="mt-3 text-sm text-destructive">Reason: {enquiry.rejection_reason}</p> : null}
              <Button asChild variant="outline" size="sm" className="mt-4"><Link href="/seller/application">View application</Link></Button>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No seller application found.</p>
          )}
        </Panel>
        <Panel title="Membership">
          {membership ? (
            <div>
              <p className="font-semibold">{membership.plan_name}</p>
              <p className="mt-1 text-sm text-muted-foreground">Expires {new Date(membership.expires_at).toLocaleDateString()}</p>
              <StatusBadge status="active" />
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No active membership.</p>
          )}
          <Button asChild variant="outline" size="sm" className="mt-4"><Link href="/seller/membership">Manage membership</Link></Button>
        </Panel>
      </div>
      <section className="mt-6">
        <Panel
          title="Recent orders"
          action={<Button asChild size="sm" variant="outline"><Link href="/seller/orders">View all</Link></Button>}
        >
          {!sellerOrders ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Loading recent orders…</p>
          ) : sellerOrders.length ? (
            <ul className="divide-y">
              {sellerOrders.slice(0, 5).map((item) => (
                <li key={item.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <ProductThumbnail src={item.product_image} alt={item.product_name} className="size-12 rounded-lg" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{item.product_name}</p>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                      Order {item.order?.order_number ?? "—"} · {item.order?.ship_city ?? "Customer"}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <StatusBadge status={item.status} />
                    <span className="text-xs font-semibold">{inr(item.line_total_paise)}</span>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="py-6 text-center text-sm text-muted-foreground">New orders will appear here with their products and fulfillment status.</p>
          )}
        </Panel>
      </section>
    </>
  );
}
