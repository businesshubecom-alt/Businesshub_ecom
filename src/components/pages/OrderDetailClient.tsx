"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Truck } from "lucide-react";
import { fmtDateTime, inr } from "@/lib/format";
import { useAction } from "@/lib/shop";
import { Container, SiteLayout } from "@/components/site/SiteLayout";
import { ConfirmButton, RouteNotFound, StatusBadge } from "@/components/site/bits";
import { OrderTracker } from "@/components/site/OrderBits";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cancelDemoOrder, getDemoOrders } from "@/lib/demo-orders";

export function OrderDetailClient({ orderId }: { orderId: string }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const { data: order, isLoading } = useQuery({
    queryKey: ["demo-orders", orderId],
    enabled: mounted,
    queryFn: () => getDemoOrders().find((item) => item.id === orderId) ?? null,
  });

  const cancel = useAction(async () => {
    cancelDemoOrder(orderId);
  }, "Order cancelled");

  if (!mounted || isLoading) {
    return (
      <SiteLayout>
        <Container className="max-w-4xl">
          <Skeleton className="h-64 w-full" />
        </Container>
      </SiteLayout>
    );
  }

  if (!order) {
    return (
      <SiteLayout>
        <RouteNotFound />
      </SiteLayout>
    );
  }

  const canCancel =
    ["placed", "processing"].includes(order.status) &&
    !order.items.some((i) => ["shipped", "delivered"].includes(i.status));

  return (
    <SiteLayout>
      <Container className="max-w-4xl">
        <Link href="/orders" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" /> All orders
        </Link>
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              {order.status === "placed" ? "Thank you for your order" : `Order ${order.order_number}`}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">Placed {fmtDateTime(order.created_at)}</p>
          </div>
          <div className="flex items-center gap-2">
            <StatusBadge status={order.status} />
            {canCancel ? (
              <ConfirmButton
                title="Cancel this order?"
                text="All items in this order will be cancelled. This cannot be undone."
                confirmLabel="Cancel order"
                onConfirm={() => cancel.mutate(undefined)}
              >
                <Button variant="outline" size="sm" disabled={cancel.isPending}>
                  Cancel order
                </Button>
              </ConfirmButton>
            ) : null}
          </div>
        </div>
        <section className="rounded-xl border bg-card p-5 shadow-card">
          <h2 className="mb-4 font-semibold">Tracking</h2>
          <OrderTracker status={order.status} />
        </section>
        <section className="mt-6 rounded-xl border bg-card shadow-card">
          <h2 className="border-b px-5 py-3 font-semibold">Items</h2>
          <ul className="divide-y">
            {order.items.map((i) => (
              <li key={i.id} className="flex gap-4 p-4">
                <div className="size-16 shrink-0 overflow-hidden rounded-lg bg-muted">
                  {i.product_image ? <img src={i.product_image} alt="" className="size-full object-cover" /> : null}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{i.product_name}</p>
                  <p className="text-sm text-muted-foreground">
                    {i.quantity} × {inr(i.unit_price_paise)}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <StatusBadge status={i.status} />
                    {i.tracking_number ? (
                      <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                        <Truck className="size-3.5" /> {i.carrier ? `${i.carrier} · ` : ""}
                        {i.tracking_number}
                      </span>
                    ) : null}
                    {i.status === "delivered" && i.product_id ? (
                      <Link href={`/product/${i.product_id}`} className="text-xs font-medium text-info hover:underline">
                        Write a review
                      </Link>
                    ) : null}
                  </div>
                </div>
                <p className="shrink-0 font-semibold">{inr(i.line_total_paise)}</p>
              </li>
            ))}
          </ul>
        </section>
        <div className="mt-6 grid gap-6 sm:grid-cols-2">
          <section className="rounded-xl border bg-card p-5 text-sm shadow-card">
            <h2 className="mb-2 font-semibold">Delivery address</h2>
            <p>{order.ship_name}</p>
            <p className="text-muted-foreground">
              {order.ship_line1}
              {order.ship_line2 ? `, ${order.ship_line2}` : ""}
            </p>
            <p className="text-muted-foreground">
              {order.ship_city}, {order.ship_state} {order.ship_pincode}
            </p>
            <p className="text-muted-foreground">{order.ship_phone}</p>
          </section>
          <section className="rounded-xl border bg-card p-5 text-sm shadow-card">
            <h2 className="mb-2 font-semibold">Payment</h2>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Method</span>
              <span>{order.payment_method === "cod" ? "Cash on delivery" : "Online"}</span>
            </div>
            <div className="mt-1 flex justify-between">
              <span className="text-muted-foreground">Status</span>
              <StatusBadge status={order.payment_status} />
            </div>
            <div className="mt-3 flex justify-between border-t pt-3 font-bold">
              <span>Total</span>
              <span>{inr(order.total_paise)}</span>
            </div>
          </section>
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button asChild>
            <Link href="/orders">View my orders</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/products">Continue shopping</Link>
          </Button>
        </div>
      </Container>
    </SiteLayout>
  );
}
