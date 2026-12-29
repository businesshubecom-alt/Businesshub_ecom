"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { orderService } from "@/services/order.service";
import { vendorService } from "@/services/vendor.service";
import type { OrderStatus, VendorSubOrder } from "@/types";
import { errMsg, fmtDateTime, inr } from "@/utils/format";
import { DataTable } from "@/components/common/DataTable";
import { PageHeader } from "@/components/common/States";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export default function VendorOrdersPage() {
  const [subOrders, setSubOrders] = useState<VendorSubOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [carrier, setCarrier] = useState("BlueDart");
  const [trackingNumber, setTrackingNumber] = useState("");

  const load = async () => {
    setLoading(true);
    const v = await vendorService.getMyVendorProfile();
    if (v) {
      const list = await orderService.listVendorSubOrders(v.id);
      setSubOrders(list);
    }
    setLoading(false);
  };

  useEffect(() => {
    void load();
  }, []);

  const updateStatus = async (subOrderId: string, status: OrderStatus) => {
    try {
      await orderService.updateSubOrderStatus(subOrderId, {
        status,
        ...(status === "shipped" ? { carrier, trackingNumber: trackingNumber || `TRK-${Date.now().toString().slice(-6)}` } : {}),
      });
      toast.success(`Sub-order marked as ${status}`);
      await load();
    } catch (error) {
      toast.error(errMsg(error));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Vendor Orders & Fulfillment"
        description="Accept orders, pack shipments, enter tracking IDs, and manage returns"
      />

      <div className="grid max-w-xl gap-3 sm:grid-cols-2">
        <Input value={carrier} onChange={(e) => setCarrier(e.target.value)} placeholder="Shipping Carrier (e.g. BlueDart)" />
        <Input value={trackingNumber} onChange={(e) => setTrackingNumber(e.target.value)} placeholder="Tracking ID (optional)" />
      </div>

      <DataTable<VendorSubOrder>
        rows={subOrders}
        rowKey={(s) => s.id}
        loading={loading}
        emptyTitle="No sub-orders yet"
        columns={[
          {
            header: "Sub-Order",
            cell: (s) => (
              <div>
                <p className="font-semibold text-secondary">{s.subOrderNumber}</p>
                <p className="text-xs text-muted-foreground">{fmtDateTime(s.updatedAt)}</p>
              </div>
            ),
          },
          {
            header: "Items",
            cell: (s) => (
              <div className="text-xs">
                {s.items.map((i) => (
                  <p key={i.offerId}>
                    {i.quantity} × {i.productName}
                  </p>
                ))}
              </div>
            ),
          },
          { header: "Total", cell: (s) => <span className="font-bold text-secondary">{inr(s.totalPaise)}</span> },
          { header: "Status", cell: (s) => <StatusBadge status={s.status} /> },
          {
            header: "Tracking",
            cell: (s) => (s.trackingNumber ? <span className="font-mono text-xs">{s.carrier}: {s.trackingNumber}</span> : "—"),
          },
          {
            header: "Workflow",
            cell: (s) => (
              <div className="flex flex-wrap gap-1.5">
                <Select value={s.status} onValueChange={(v) => void updateStatus(s.id, v as OrderStatus)}>
                  <SelectTrigger className="w-36">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="placed">Placed</SelectItem>
                    <SelectItem value="accepted">Accept Order</SelectItem>
                    <SelectItem value="packed">Packed</SelectItem>
                    <SelectItem value="shipped">Shipped</SelectItem>
                    <SelectItem value="delivered">Delivered</SelectItem>
                    <SelectItem value="cancelled">Cancelled</SelectItem>
                    <SelectItem value="returned">Approve Return</SelectItem>
                  </SelectContent>
                </Select>
                {s.status === "placed" ? (
                  <Button size="sm" onClick={() => void updateStatus(s.id, "accepted")}>
                    Accept
                  </Button>
                ) : null}
              </div>
            ),
          },
        ]}
      />
    </div>
  );
}
