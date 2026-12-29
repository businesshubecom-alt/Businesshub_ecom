"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Package } from "lucide-react";
import { orderService } from "@/services/order.service";
import type { MasterOrder } from "@/types";
import { fmtDateTime, inr } from "@/utils/format";
import { StatusBadge } from "@/components/common/StatusBadge";
import { EmptyState, LoadingSkeleton, PageHeader } from "@/components/common/States";
import { Button } from "@/components/ui/button";

export default function CustomerOrdersPage() {
  const [orders, setOrders] = useState<MasterOrder[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void orderService.listMyOrders().then((list) => {
      setOrders(list);
      setLoading(false);
    });
  }, []);

  return (
    <div>
      <PageHeader title="My Orders" description="Track master orders and per-vendor shipments" />

      {loading ? (
        <LoadingSkeleton rows={4} />
      ) : orders.length === 0 ? (
        <EmptyState
          icon={Package}
          title="No orders yet"
          description="Your multi-vendor orders will appear here."
          action={<Button asChild><Link href="/products">Start Shopping</Link></Button>}
        />
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div key={order.id} className="rounded-xl border bg-card p-5 shadow-card">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3">
                <div>
                  <p className="font-bold text-secondary">Order {order.orderNumber}</p>
                  <p className="text-xs text-muted-foreground">
                    Placed {fmtDateTime(order.createdAt)} · {order.subOrders.length} vendor shipment(s)
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={order.paymentStatus} />
                  <StatusBadge status={order.status} />
                  <span className="text-base font-extrabold text-secondary">{inr(order.payablePaise)}</span>
                </div>
              </div>
              <div className="mt-3 space-y-2">
                {order.subOrders.map((sub) => (
                  <div key={sub.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-muted/40 px-3 py-2 text-xs">
                    <span className="font-semibold text-secondary">{sub.vendorName} ({sub.subOrderNumber})</span>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={sub.status} />
                      {sub.trackingNumber ? <span className="text-muted-foreground">{sub.carrier}: {sub.trackingNumber}</span> : null}
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-4 flex justify-end">
                <Button asChild size="sm" variant="outline">
                  <Link href={`/account/orders/${order.id}`}>View Details & Track</Link>
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
