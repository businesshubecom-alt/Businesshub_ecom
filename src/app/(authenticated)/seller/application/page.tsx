"use client";

import Link from "next/link";
import { useEnquiryEvents, useEnquiryStatus } from "@/lib/dashboard";
import { PageTitle, StatusBadge } from "@/components/site/bits";
import { Panel } from "@/components/site/Dashboard";
import { Button } from "@/components/ui/button";

export default function SellerApplicationPage() {
  const { data: enquiry } = useEnquiryStatus();
  const { data: events } = useEnquiryEvents(enquiry?.id);
  return (
    <>
      <PageTitle title="Seller application" text="Track review decisions and required updates." />
      {!enquiry ? (
        <Panel title="No application">
          <p className="text-sm text-muted-foreground">Submit an application to become a seller.</p>
          <Button asChild className="mt-4"><Link href="/become-seller">Apply now</Link></Button>
        </Panel>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <Panel title="Current status">
            <StatusBadge status={enquiry.status} />
            <dl className="mt-4 grid gap-3 text-sm">
              <div><dt className="text-muted-foreground">Business</dt><dd className="font-medium">{enquiry.business_name}</dd></div>
              <div><dt className="text-muted-foreground">Category</dt><dd>{enquiry.product_category}</dd></div>
              <div><dt className="text-muted-foreground">Email</dt><dd>{enquiry.email}</dd></div>
              <div><dt className="text-muted-foreground">Phone</dt><dd>{enquiry.phone}</dd></div>
            </dl>
            {enquiry.rejection_reason ? <p className="mt-4 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">Reason: {enquiry.rejection_reason}</p> : null}
            {enquiry.admin_note ? <p className="mt-3 rounded-lg bg-warning/10 p-3 text-sm">{enquiry.admin_note}</p> : null}
          </Panel>
          <Panel title="Review history">
            <ol className="space-y-3">
              {events?.map((event) => (
                <li key={event.id} className="border-l-2 border-primary/20 pl-3">
                  <StatusBadge status={event.status} />
                  {event.note ? <p className="mt-1 text-sm text-muted-foreground">{event.note}</p> : null}
                  <p className="mt-1 text-xs text-muted-foreground">{new Date(event.created_at).toLocaleString()}</p>
                </li>
              ))}
            </ol>
          </Panel>
        </div>
      )}
    </>
  );
}
