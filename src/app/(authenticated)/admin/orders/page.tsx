"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { fmtDate, inr } from "@/lib/format";
import { PageTitle, ProductThumbnail, StatusBadge } from "@/components/site/bits";
import { SimpleTable } from "@/components/site/Dashboard";
import { Button } from "@/components/ui/button";
import { getDemoOrders, updateDemoOrderPayment } from "@/lib/demo-orders";

export default function AdminOrdersPage() {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ["admin-orders"],
    queryFn: async () => getDemoOrders(),
  });

  const markPaid = async (id: string) => {
    updateDemoOrderPayment(id, "paid");
    toast.success("COD payment marked as collected");
    await qc.invalidateQueries();
  };

  return (
    <>
      <PageTitle title="Order management" text="View platform orders and confirm COD collection." />
      <SimpleTable
        rows={data}
        rowKey={(row) => row.id}
        empty={<p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">No orders.</p>}
        columns={[
          { head: "Order", cell: (row) => <div><p className="font-medium">{row.order_number}</p><p className="text-xs text-muted-foreground">{fmtDate(row.created_at)}</p></div> },
          { head: "Customer", cell: (row) => <div><p>{row.ship_name}</p><p className="text-xs text-muted-foreground">{row.ship_city}</p></div> },
          {
            head: "Items & tracking",
            cell: (row) => (
              <div className="space-y-2">
                {row.items.map((item, index) => (
                  <div key={item.id ?? `${item.product_name}-${index}`} className="flex items-center gap-2.5">
                    <ProductThumbnail src={item.product_image} alt={item.product_name} className="size-10 rounded-lg" />
                    <div className="min-w-0">
                      <p className="text-xs font-medium">{item.product_name} × {item.quantity}</p>
                      {item.tracking_number ? <p className="mt-0.5 text-xs text-muted-foreground">{item.carrier ? `${item.carrier} · ` : ""}{item.tracking_number}</p> : null}
                    </div>
                  </div>
                ))}
              </div>
            ),
          },
          { head: "Status", cell: (row) => <StatusBadge status={row.status} /> },
          { head: "Payment", cell: (row) => <StatusBadge status={row.payment_status} /> },
          { head: "Total", cell: (row) => inr(row.total_paise) },
          { head: "Action", cell: (row) => (row.payment_method === "cod" && row.payment_status === "pending" ? <Button size="sm" onClick={() => void markPaid(row.id)}>Mark paid</Button> : "—") },
        ]}
      />
    </>
  );
}
