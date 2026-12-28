"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { adminService } from "@/services/admin.service";
import { orderService } from "@/services/order.service";
import type { MasterOrder, OrderStatus } from "@/types";
import { fmtDateTime, inr } from "@/utils/format";
import { DataTable } from "@/components/common/DataTable";
import { PageHeader } from "@/components/common/States";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<MasterOrder[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    setOrders(await adminService.listAllOrders());
    setLoading(false);
  };

  useEffect(() => {
    void load();
  }, []);

  const updateSubOrder = async (subId: string, status: OrderStatus) => {
    await orderService.updateSubOrderStatus(subId, { status });
    toast.success(`Sub-order updated to ${status}`);
    await load();
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Master Orders & Sub-Orders" description="Monitor multi-vendor orders, payments, shipments, returns, and refunds" />

      <DataTable<MasterOrder>
        rows={orders}
        rowKey={(o) => o.id}
        loading={loading}
        columns={[
          {
            header: "Master Order",
            cell: (o) => (
              <div>
                <p className="font-semibold text-secondary">{o.orderNumber}</p>
                <p className="text-xs text-muted-foreground">{o.customerName} · {fmtDateTime(o.createdAt)}</p>
              </div>
            ),
          },
          {
            header: "Vendor Sub-Orders",
            cell: (o) => (
              <div className="space-y-1.5 text-xs">
                {o.subOrders.map((sub) => (
                  <div key={sub.id} className="flex flex-wrap items-center gap-2 rounded bg-muted/40 px-2 py-1">
                    <span className="font-semibold">{sub.vendorName}</span>
                    <StatusBadge status={sub.status} />
                    {sub.status === "return_requested" ? (
                      <Button size="sm" variant="outline" onClick={() => void updateSubOrder(sub.id, "refunded")}>
                        Approve Refund
                      </Button>
                    ) : null}
                  </div>
                ))}
              </div>
            ),
          },
          { header: "Gateway", cell: (o) => <span className="uppercase text-xs font-semibold">{o.paymentGateway}</span> },
          { header: "Payment", cell: (o) => <StatusBadge status={o.paymentStatus} /> },
          { header: "Payable", cell: (o) => <span className="font-bold text-secondary">{inr(o.payablePaise)}</span> },
        ]}
      />
    </div>
  );
}
