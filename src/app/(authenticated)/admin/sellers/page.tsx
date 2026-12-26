"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getLocalMemberships, getLocalSellers, updateLocalSeller } from "@/lib/local-store";
import { PageTitle, StatusBadge } from "@/components/site/bits";
import { SimpleTable } from "@/components/site/Dashboard";
import { Button } from "@/components/ui/button";

export default function AdminSellersPage() {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ["admin-sellers"],
    queryFn: async () => {
      const memberships = getLocalMemberships();
      return getLocalSellers().map((seller) => ({
        ...seller,
        memberships: memberships.filter((m) => m.seller_id === seller.id || m.user_id === seller.user_id),
      }));
    },
  });

  const setStatus = async (id: string, status: "active" | "suspended" | "deactivated") => {
    updateLocalSeller(id, { status });
    toast.success(`Seller ${status}`);
    await qc.invalidateQueries();
  };

  return (
    <>
      <PageTitle title="Seller management" text="Manage approved store accounts." />
      <SimpleTable
        rows={data}
        rowKey={(row) => row.id}
        empty={<p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">No seller profiles.</p>}
        columns={[
          { head: "Store", cell: (row) => <div><p className="font-medium">{row.store_name}</p><p className="text-xs text-muted-foreground">{row.seller_code}</p></div> },
          { head: "Contact", cell: (row) => <div><p>{row.contact_email}</p><p className="text-xs text-muted-foreground">{row.contact_phone}</p></div> },
          { head: "Status", cell: (row) => <StatusBadge status={row.status} /> },
          { head: "Membership", cell: (row) => row.memberships?.[0]?.plan_name ?? "None" },
          {
            head: "Actions",
            cell: (row) => (
              <div className="flex gap-1">
                {row.status !== "active" ? <Button size="sm" onClick={() => void setStatus(row.id, "active")}>Activate</Button> : <Button size="sm" variant="outline" onClick={() => void setStatus(row.id, "suspended")}>Suspend</Button>}
                {row.status !== "deactivated" ? <Button size="sm" variant="destructive" onClick={() => void setStatus(row.id, "deactivated")}>Deactivate</Button> : null}
              </div>
            ),
          },
        ]}
      />
    </>
  );
}
