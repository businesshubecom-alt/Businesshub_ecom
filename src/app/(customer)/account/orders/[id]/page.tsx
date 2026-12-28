"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Package, RotateCcw, Store, Truck } from "lucide-react";
import { toast } from "sonner";
import { orderService } from "@/services/order.service";
import type { MasterOrder } from "@/types";
import { errMsg, fmtDateTime, inr } from "@/utils/format";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { StatusBadge } from "@/components/common/StatusBadge";
import { EmptyState, LoadingSkeleton, PageHeader } from "@/components/common/States";
import { Button } from "@/components/ui/button";

const STEPS = ["placed", "accepted", "packed", "shipped", "delivered"] as const;

export default function CustomerOrderDetailPage() {
  const params = useParams<{ id: string }>();
  const [order, setOrder] = useState<MasterOrder | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const found = await orderService.getById(params.id);
    setOrder(found);
    setLoading(false);
  };

  useEffect(() => {
    void load();
  }, [params.id]);

  const handleAction = async (subOrderId: string, status: "cancelled" | "return_requested") => {
    try {
      await orderService.updateSubOrderStatus(subOrderId, {
        status,
        returnReason: status === "return_requested" ? "Customer requested return" : "Customer cancelled",
      });
      toast.success(status === "cancelled" ? "Vendor sub-order cancelled" : "Return requested");
      await load();
    } catch (error) {
      toast.error(errMsg(error));
    }
  };

  if (loading) return <LoadingSkeleton rows={5} />;
  if (!order) {
    return (
      <EmptyState
        icon={Package}
        title="Order not found"
        action={<Button asChild><Link href="/account/orders">Back to orders</Link></Button>}
      />
    );
  }

  return (
    <div>
      <Link href="/account/orders" className="mb-4 inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-primary">
        <ArrowLeft className="size-3.5" /> Back to My Orders
      </Link>

      <PageHeader
        title={`Order ${order.orderNumber}`}
        description={`Placed on ${fmtDateTime(order.createdAt)} · Gateway: ${order.paymentGateway.toUpperCase()}`}
        actions={
          <div className="flex items-center gap-2">
            <StatusBadge status={order.paymentStatus} />
            <StatusBadge status={order.status} />
          </div>
        }
      />

      <div className="space-y-4">
        {order.subOrders.map((sub) => {
          const stepIndex = STEPS.indexOf(sub.status as (typeof STEPS)[number]);
          return (
            <section key={sub.id} className="rounded-xl border bg-card p-5 shadow-card">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
                <div>
                  <p className="flex items-center gap-1.5 font-bold text-secondary">
                    <Store className="size-4 text-primary" /> {sub.vendorName}
                  </p>
                  <p className="text-xs text-muted-foreground">Sub-order: {sub.subOrderNumber}</p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={sub.status} />
                  {sub.status === "placed" || sub.status === "accepted" ? (
                    <ConfirmDialog
                      title="Cancel vendor sub-order?"
                      description="Only this vendor's shipment will be cancelled."
                      onConfirm={() => void handleAction(sub.id, "cancelled")}
                    >
                      <Button size="sm" variant="outline">Cancel</Button>
                    </ConfirmDialog>
                  ) : null}
                  {sub.status === "delivered" ? (
                    <ConfirmDialog
                      title="Request return?"
                      description="Submit a return request for this vendor shipment."
                      onConfirm={() => void handleAction(sub.id, "return_requested")}
                    >
                      <Button size="sm" variant="outline">
                        <RotateCcw className="size-3.5" /> Return
                      </Button>
                    </ConfirmDialog>
                  ) : null}
                </div>
              </div>

              {stepIndex >= 0 ? (
                <div className="my-4 grid grid-cols-5 gap-2 text-center text-[11px]">
                  {STEPS.map((st, idx) => (
                    <div key={st} className="space-y-1">
                      <div className={`h-1.5 rounded-full ${idx <= stepIndex ? "bg-primary" : "bg-muted"}`} />
                      <p className={idx <= stepIndex ? "font-semibold text-secondary capitalize" : "text-muted-foreground capitalize"}>
                        {st}
                      </p>
                    </div>
                  ))}
                </div>
              ) : null}

              {sub.trackingNumber ? (
                <p className="mb-3 inline-flex items-center gap-1.5 rounded-lg bg-muted/50 px-3 py-1.5 text-xs text-secondary">
                  <Truck className="size-3.5 text-primary" /> {sub.carrier} · Tracking: <strong>{sub.trackingNumber}</strong>
                </p>
              ) : null}

              <ul className="divide-y">
                {sub.items.map((item) => (
                  <li key={item.offerId} className="flex items-center gap-3 py-3">
                    <div className="size-14 shrink-0 overflow-hidden rounded-lg bg-muted">
                      {item.productImage ? <img src={item.productImage} alt="" className="size-full object-cover" /> : null}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-secondary">{item.productName}</p>
                      <p className="text-xs text-muted-foreground">
                        {item.quantity} × {inr(item.unitPricePaise)} {item.variantLabel ? `· ${item.variantLabel}` : ""}
                      </p>
                    </div>
                    <p className="font-bold text-secondary">{inr(item.lineTotalPaise)}</p>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border bg-card p-5 text-sm shadow-card">
          <h2 className="font-bold text-secondary">Delivery Address</h2>
          <p className="mt-2 font-medium">{order.address.fullName}</p>
          <p className="text-muted-foreground">{order.address.line1}</p>
          <p className="text-muted-foreground">{order.address.city}, {order.address.state} - {order.address.pincode}</p>
          <p className="text-muted-foreground">{order.address.phone}</p>
        </div>
        <div className="rounded-xl border bg-card p-5 text-sm shadow-card">
          <h2 className="font-bold text-secondary">Payment Summary</h2>
          <div className="mt-2 space-y-1.5">
            <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>{inr(order.subtotalPaise)}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Delivery</span><span>{inr(order.deliveryTotalPaise)}</span></div>
            {order.referralCreditAppliedPaise > 0 ? (
              <div className="flex justify-between text-success"><span>Referral Credit</span><span>-{inr(order.referralCreditAppliedPaise)}</span></div>
            ) : null}
            <div className="flex justify-between border-t pt-2 font-extrabold text-secondary">
              <span>Total Paid / Payable</span>
              <span>{inr(order.payablePaise)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
