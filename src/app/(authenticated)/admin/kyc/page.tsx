"use client";

import { useQuery } from "@tanstack/react-query";
import { openDocument } from "@/lib/media";
import { fmtDate } from "@/lib/format";
import { getDemoSellerApplication } from "@/lib/demo-session";
import { PageTitle, StatusBadge } from "@/components/site/bits";
import { SimpleTable } from "@/components/site/Dashboard";
import { Button } from "@/components/ui/button";

export default function AdminKycPage() {
  const { data } = useQuery({
    queryKey: ["admin-kyc"],
    queryFn: async () => {
      const submitted = getDemoSellerApplication();
      const samples = [
        {
          id: "kyc-1",
          business_name: "FreshMart Stores",
          status: "pending",
          document_paths: ["demo/ravi-pan.pdf", "demo/ravi-address.pdf"],
          business_address: "Hyderabad",
          created_at: "2026-12-11T08:00:00Z",
        },
        {
          id: "kyc-2",
          business_name: "UrbanStyle India",
          status: "under_review",
          document_paths: ["demo/neha-gst.pdf", "demo/neha-bank.pdf"],
          business_address: "Mumbai",
          created_at: "2026-12-10T08:00:00Z",
        },
      ];
      return submitted ? [submitted, ...samples] : samples;
    },
  });
  return (
    <>
      <PageTitle title="Vendor KYC review" text="Documents are opened with private session links." />
      <SimpleTable
        rows={data}
        rowKey={(row) => row.id}
        empty={<p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">No submitted documents.</p>}
        columns={[
          {
            head: "Business",
            cell: (row) => (
              <div>
                <p className="font-medium">{row.business_name}</p>
                <p className="text-xs text-muted-foreground">{fmtDate(row.created_at)}</p>
              </div>
            ),
          },
          { head: "Status", cell: (row) => <StatusBadge status={row.status} /> },
          {
            head: "Documents",
            cell: (row) => (
              <div className="flex flex-wrap gap-1">
                {row.document_paths.map((path) => (
                  <Button key={path} size="sm" variant="outline" onClick={() => void openDocument(path)}>
                    {path.split("/").pop()?.slice(0, 18)}
                  </Button>
                ))}
              </div>
            ),
          },
          { head: "Address", cell: (row) => row.business_address },
        ]}
      />
    </>
  );
}
