"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { errMsg, fmtDate, inr } from "@/lib/format";
import { useSellerOrders } from "@/lib/dashboard";
import { PageTitle, ProductThumbnail, StatusBadge } from "@/components/site/bits";
import { SimpleTable } from "@/components/site/Dashboard";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { updateDemoOrderItem } from "@/lib/demo-orders";

export default function SellerOrdersPage() {
  const { data: items, refetch } = useSellerOrders();
  const qc = useQueryClient();
  const orderStatuses = ["placed", "processing", "shipped", "delivered"];
  const [carrier, setCarrier] = useState("");
  const [tracking, setTracking] = useState("");

  const updateStatus = async (id: string, status: string) => {
    try {
      const updated = updateDemoOrderItem(id, {
        status,
        ...(carrier.trim() ? { carrier: carrier.trim() } : {}),
        ...(tracking.trim() ? { tracking_number: tracking.trim() } : {}),
      });
      if (!updated) {
        toast.error("This order item could not be found.");
        return;
      }
    } catch (error) {
      toast.error(errMsg(error));
      return;
    }
    toast.success("Order tracking updated");
    await refetch();
    await qc.invalidateQueries();
  };

  return (
    <>
      <PageTitle title="Seller orders" text="Update fulfillment status and tracking details." />
      <div className="mb-4 grid max-w-xl gap-3 sm:grid-cols-2">
        <Input value={carrier} onChange={(event) => setCarrier(event.target.value)} placeholder="Carrier" aria-label="Carrier" />
        <Input value={tracking} onChange={(event) => setTracking(event.target.value)} placeholder="Tracking number" aria-label="Tracking number" />
      </div>
      <SimpleTable
        rows={items}
        rowKey={(row) => row.id}
        empty={<p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">No orders yet.</p>}
        columns={[
          { head: "Order", cell: (row) => <div><p className="font-medium">{row.order?.order_number}</p><p className="text-xs text-muted-foreground">{fmtDate(row.created_at)}</p></div> },
          {
            head: "Product",
            cell: (row) => (
              <div className="flex min-w-48 items-center gap-3">
                <ProductThumbnail src={row.product_image} alt={row.product_name} className="size-12 rounded-lg" />
                <div className="min-w-0">
                  <p className="line-clamp-2 font-medium">{row.product_name}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{row.quantity} × {inr(row.unit_price_paise)}</p>
                </div>
              </div>
            ),
          },
          { head: "Status", cell: (row) => <StatusBadge status={row.status} /> },
          { head: "Tracking", cell: (row) => (row.tracking_number ? <span className="text-xs">{row.carrier ? `${row.carrier} · ` : ""}{row.tracking_number}</span> : "Not assigned") },
          {
            head: "Update",
            cell: (row) =>
              row.status === "cancelled" ? (
                "Cancelled"
              ) : (
                <Select value={row.status} onValueChange={(status) => void updateStatus(row.id, status)}>
                  <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {orderStatuses
                      .filter((status) => orderStatuses.indexOf(status) >= orderStatuses.indexOf(row.status))
                      .map((status) => (
                        <SelectItem key={status} value={status}>
                          {status.charAt(0).toUpperCase()}
                          {status.slice(1)}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              ),
          },
        ]}
      />
    </>
  );
}
