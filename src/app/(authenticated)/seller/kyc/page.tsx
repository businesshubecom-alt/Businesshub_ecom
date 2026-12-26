"use client";

import { openDocument } from "@/lib/media";
import { useEnquiryStatus } from "@/lib/dashboard";
import { PageTitle, StatusBadge } from "@/components/site/bits";
import { Panel } from "@/components/site/Dashboard";
import { Button } from "@/components/ui/button";

export default function SellerKycPage() {
  const { data: enquiry } = useEnquiryStatus();
  return (
    <>
      <PageTitle title="Vendor KYC" text="Your verification documents remain private." />
      <Panel title="Application KYC">
        {!enquiry ? (
          <p className="text-sm text-muted-foreground">No application documents have been submitted.</p>
        ) : (
          <>
            <div className="mb-4 flex items-center gap-3">
              <StatusBadge status={enquiry.status} />
              <span className="text-sm text-muted-foreground">{enquiry.document_paths.length} document(s)</span>
            </div>
            {enquiry.document_paths.length ? (
              <ul className="space-y-2">
                {enquiry.document_paths.map((path: string) => (
                  <li key={path} className="flex items-center justify-between rounded-lg border px-3 py-2 text-sm">
                    <span className="truncate">{path.split("/").pop()}</span>
                    <Button size="sm" variant="outline" onClick={() => void openDocument(path)}>View privately</Button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">No documents are attached to this application.</p>
            )}
          </>
        )}
      </Panel>
    </>
  );
}
