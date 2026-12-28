"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { adminService } from "@/services/admin.service";
import type { Vendor, VendorApprovalStatus } from "@/types";
import { inr } from "@/utils/format";
import { DataTable } from "@/components/common/DataTable";
import { PageHeader } from "@/components/common/States";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";

export default function AdminVendorsPage() {
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    setVendors(await adminService.listVendors());
    setLoading(false);
  };

  useEffect(() => {
    void load();
  }, []);

  const review = async (id: string, status: VendorApprovalStatus) => {
    await adminService.reviewVendor(id, status, status === "rejected" ? "Incomplete KYC documentation" : undefined);
    toast.success(`Vendor ${status}`);
    await load();
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Vendor & KYC Management" description="Review vendor registrations, verify KYC documents, and track store performance" />

      <DataTable<Vendor>
        rows={vendors}
        rowKey={(v) => v.id}
        loading={loading}
        columns={[
          {
            header: "Store",
            cell: (v) => (
              <div>
                <p className="font-semibold text-secondary">{v.storeName}</p>
                <p className="text-xs text-muted-foreground">{v.vendorCode} · {v.city}</p>
              </div>
            ),
          },
          {
            header: "KYC Docs",
            cell: (v) => (
              <div className="text-xs">
                {v.kycDocuments.length} doc(s) · {v.kycDocuments.every((d) => d.verified) && v.kycDocuments.length > 0 ? "Verified" : "Pending"}
              </div>
            ),
          },
          {
            header: "Performance",
            cell: (v) => (
              <div className="text-xs">
                <p className="font-semibold text-secondary">{inr(v.totalSalesPaise)}</p>
                <p className="text-muted-foreground">{v.totalOrders} orders · ★ {v.ratingAvg.toFixed(1)}</p>
              </div>
            ),
          },
          { header: "Status", cell: (v) => <StatusBadge status={v.approvalStatus} /> },
          {
            header: "Moderation",
            cell: (v) => (
              <div className="flex flex-wrap gap-1.5">
                {v.approvalStatus !== "approved" ? (
                  <Button size="sm" onClick={() => void review(v.id, "approved")}>Approve</Button>
                ) : null}
                {v.approvalStatus !== "rejected" ? (
                  <Button size="sm" variant="destructive" onClick={() => void review(v.id, "rejected")}>Reject</Button>
                ) : null}
              </div>
            ),
          },
        ]}
      />
    </div>
  );
}
