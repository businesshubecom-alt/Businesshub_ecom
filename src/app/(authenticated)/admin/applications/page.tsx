"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { SellerEnquiry } from "@/lib/types";
import { fmtDate } from "@/lib/format";
import { openDocument } from "@/lib/media";
import { PageTitle, ReasonDialog, StatusBadge } from "@/components/site/bits";
import { SimpleTable } from "@/components/site/Dashboard";
import { Button } from "@/components/ui/button";
import {
  addDemoNotification,
  getDemoSellerApplication,
  setDemoSellerApplicationStatus,
} from "@/lib/demo-session";

type AdminApplication = SellerEnquiry & { is_demo_sample: boolean };

const SAMPLE_APPLICATIONS: AdminApplication[] = [
  {
    id: "app-1",
    user_id: "demo-app-1",
    can_resubmit: true,
    reviewed_at: null,
    reviewed_by: null,
    business_name: "FreshMart Stores",
    full_name: "Ravi Kumar",
    email: "ravi@example.com",
    phone: "9876543210",
    product_category: "Grocery",
    business_address: "Hyderabad",
    description: "Fresh grocery products",
    document_paths: ["demo/ravi-kyc.pdf"],
    status: "pending",
    rejection_reason: null,
    admin_note: null,
    created_at: "2026-12-11T08:00:00Z",
    updated_at: "2026-12-11T08:00:00Z",
    is_demo_sample: true,
  },
  {
    id: "app-2",
    user_id: "demo-app-2",
    can_resubmit: true,
    reviewed_at: "2026-12-10T10:00:00Z",
    reviewed_by: "demo-admin",
    business_name: "UrbanStyle India",
    full_name: "Neha Sharma",
    email: "neha@example.com",
    phone: "9876543211",
    product_category: "Fashion",
    business_address: "Mumbai",
    description: "Fashion products",
    document_paths: ["demo/neha-kyc.pdf"],
    status: "under_review",
    rejection_reason: null,
    admin_note: null,
    created_at: "2026-12-10T08:00:00Z",
    updated_at: "2026-12-10T10:00:00Z",
    is_demo_sample: true,
  },
  {
    id: "app-3",
    user_id: "demo-app-3",
    can_resubmit: true,
    reviewed_at: "2026-12-09T12:00:00Z",
    reviewed_by: "demo-admin",
    business_name: "HomeCraft",
    full_name: "Arjun Reddy",
    email: "arjun@example.com",
    phone: "9876543212",
    product_category: "Home & Kitchen",
    business_address: "Bengaluru",
    description: "Handmade home products",
    document_paths: [],
    status: "rejected",
    rejection_reason: "KYC address proof is missing.",
    admin_note: null,
    created_at: "2026-12-09T08:00:00Z",
    updated_at: "2026-12-09T12:00:00Z",
    is_demo_sample: true,
  },
];

export default function AdminApplicationsPage() {
  const qc = useQueryClient();
  const [filter, setFilter] = useState("all");
  const { data } = useQuery<AdminApplication[]>({
    queryKey: ["admin-applications", filter],
    queryFn: async () => {
      const application = getDemoSellerApplication();
      const rows = application ? [{ ...application, is_demo_sample: false }, ...SAMPLE_APPLICATIONS] : SAMPLE_APPLICATIONS;
      return filter === "all" ? rows : rows.filter((row) => row.status === filter);
    },
  });

  const review = async (id: string, action: string, reason?: string) => {
    const application = data?.find((row) => row.id === id);
    if (!application || application.is_demo_sample) {
      toast.error("Sample applications are view-only. Submit a seller application to test review notifications.");
      return;
    }
    if (action !== "approved" && action !== "rejected" && action !== "under_review" && action !== "info_requested") return;
    const status = action;
    setDemoSellerApplicationStatus(status, reason);
    const title =
      status === "approved"
        ? "Seller application approved"
        : status === "rejected"
          ? "Seller application rejected"
          : status === "info_requested"
            ? "More information requested"
            : "Seller application under review";
    const body =
      status === "approved"
        ? `Your application for ${application.business_name} was approved. Seller Central is now available to this demo account.`
        : status === "rejected"
          ? `Your application for ${application.business_name} was rejected. Reason: ${reason ?? "Please update and resubmit your application."}`
          : status === "info_requested"
            ? `The Super Admin requested more information for ${application.business_name}: ${reason ?? "Please review your application."}`
            : `The Super Admin is reviewing your application for ${application.business_name}.`;
    addDemoNotification({
      id: crypto.randomUUID(),
      user_id: application.user_id,
      type: `seller_application_${status}`,
      title,
      body,
      link: status === "approved" ? "/seller" : "/become-seller",
      is_read: false,
      created_at: new Date().toISOString(),
    });
    toast.success(status === "approved" ? "Application approved and seller access enabled" : `Application ${status.replace("_", " ")}`);
    await qc.invalidateQueries();
  };

  return (
    <>
      <PageTitle title="Seller applications" text="Review applications and KYC documents.">
        <select
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          className="h-9 rounded-md border bg-background px-3 text-sm"
        >
          <option value="all">All statuses</option>
          <option value="pending">Pending</option>
          <option value="under_review">Under review</option>
          <option value="info_requested">Information requested</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
      </PageTitle>
      <SimpleTable
        rows={data}
        rowKey={(row) => row.id}
        empty={<p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">No applications found.</p>}
        columns={[
          {
            head: "Business",
            cell: (row) => (
              <div>
                <p className="font-medium">{row.business_name}</p>
                <p className="text-xs text-muted-foreground">
                  {row.full_name} · {fmtDate(row.created_at)}
                </p>
              </div>
            ),
          },
          {
            head: "Contact",
            cell: (row) => (
              <div>
                <p>{row.email}</p>
                <p className="text-xs text-muted-foreground">{row.phone}</p>
              </div>
            ),
          },
          { head: "Status", cell: (row) => <StatusBadge status={row.status} /> },
          {
            head: "KYC",
            cell: (row) =>
              row.document_paths.length ? (
                <div className="flex flex-wrap gap-1">
                  {row.document_paths.map((path) => (
                    <Button key={path} size="sm" variant="outline" onClick={() => void openDocument(path)}>
                      Document
                    </Button>
                  ))}
                </div>
              ) : (
                "None"
              ),
          },
          {
            head: "Actions",
            cell: (row) =>
              row.is_demo_sample ? (
                <span className="text-xs text-muted-foreground">Sample record</span>
              ) : row.status === "approved" || row.status === "rejected" ? (
                row.rejection_reason ? (
                  <span className="text-xs text-destructive">{row.rejection_reason}</span>
                ) : (
                  "Decided"
                )
              ) : (
                <div className="flex flex-wrap gap-1">
                  {row.status === "pending" ? (
                    <Button size="sm" variant="outline" onClick={() => void review(row.id, "under_review")}>
                      Review
                    </Button>
                  ) : null}
                  <ReasonDialog title="Request more information" onSubmit={(reason) => void review(row.id, "info_requested", reason)}>
                    <Button size="sm" variant="outline">
                      Request info
                    </Button>
                  </ReasonDialog>
                  <Button size="sm" onClick={() => void review(row.id, "approved")}>
                    Approve
                  </Button>
                  <ReasonDialog title="Reject application" onSubmit={(reason) => void review(row.id, "rejected", reason)}>
                    <Button size="sm" variant="destructive">
                      Reject
                    </Button>
                  </ReasonDialog>
                </div>
              ),
          },
        ]}
      />
    </>
  );
}
