"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Store } from "lucide-react";
import { useMe } from "@/lib/auth";
import { uploadDocument } from "@/lib/media";
import { errMsg } from "@/lib/format";
import { useEnquiryEvents, useEnquiryStatus } from "@/lib/dashboard";
import { SiteLayout } from "@/components/site/SiteLayout";
import { EmptyState, PageTitle, StatusBadge } from "@/components/site/bits";
import { Field } from "@/components/site/Field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  addDemoNotification,
  saveDemoSellerApplication,
  setDemoSellerApplicationStatus,
} from "@/lib/demo-session";

export function BecomeSellerClient() {
  const { data: me } = useMe();
  const { data: enquiry, refetch } = useEnquiryStatus();
  const { data: events } = useEnquiryEvents(enquiry?.id);
  const [documents, setDocuments] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!me) {
      toast.error("Please sign in first");
      return;
    }
    const form = new FormData(event.currentTarget);
    setSaving(true);
    const now = new Date().toISOString();
    const businessName = String(form.get("business_name"));
    saveDemoSellerApplication({
      id: "demo-enquiry",
      user_id: me.id,
      can_resubmit: true,
      full_name: String(form.get("full_name")),
      business_name: businessName,
      email: String(form.get("email")),
      phone: String(form.get("phone")),
      business_address: String(form.get("business_address")),
      product_category: String(form.get("product_category")),
      description: String(form.get("description")),
      document_paths: documents,
      status: "pending",
      rejection_reason: null,
      admin_note: null,
      created_at: now,
      updated_at: now,
      reviewed_at: null,
      reviewed_by: null,
    });
    setDemoSellerApplicationStatus("pending");
    addDemoNotification({
      id: crypto.randomUUID(),
      user_id: me.id,
      type: "seller_application",
      title: "Seller application submitted",
      body: `${businessName} is pending Super Admin review.`,
      link: "/become-seller",
      is_read: false,
      created_at: now,
    });
    addDemoNotification({
      id: crypto.randomUUID(),
      user_id: "demo-admin",
      type: "seller_application_submitted",
      title: "Seller application received",
      body: `${businessName} submitted a seller application for review.`,
      link: "/admin/applications",
      is_read: false,
      created_at: now,
    });
    setSaving(false);
    toast.success("Seller application submitted for admin approval");
    await refetch();
  };

  const upload = async (files: FileList | null) => {
    if (!me || !files?.length) return;
    try {
      const paths = await Promise.all(Array.from(files).map((file) => uploadDocument(file, me.id)));
      setDocuments((current) => [...current, ...paths]);
      toast.success("Documents uploaded privately");
    } catch (error) {
      toast.error(errMsg(error));
    }
  };

  return (
    <SiteLayout>
      <div className="mx-auto max-w-4xl px-4 py-8">
        <PageTitle title="Become a seller" text="Apply to open a verified store on Bznesshub." />
        {!me ? (
          <EmptyState icon={Store} title="Sign in to apply" text="Your seller application is connected to your account.">
            <Button asChild>
              <Link href="/auth">Sign in or register</Link>
            </Button>
          </EmptyState>
        ) : enquiry ? (
          <div className="space-y-6">
            <section className="rounded-xl border bg-card p-5 shadow-card">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm text-muted-foreground">Application status</p>
                  <p className="mt-1 font-semibold">{enquiry.business_name}</p>
                </div>
                <StatusBadge status={enquiry.status} />
              </div>
              {enquiry.rejection_reason ? (
                <p className="mt-4 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
                  Rejection reason: {enquiry.rejection_reason}
                </p>
              ) : null}
              {enquiry.admin_note ? (
                <p className="mt-3 rounded-lg bg-warning/10 p-3 text-sm">{enquiry.admin_note}</p>
              ) : null}
              {enquiry.status === "approved" ? (
                <Button asChild className="mt-4">
                  <Link href="/seller/membership">View membership</Link>
                </Button>
              ) : null}
              {enquiry.status === "rejected" ? (
                <Button
                  className="mt-4"
                  onClick={() => {
                    setDemoSellerApplicationStatus("pending");
                    const now = new Date().toISOString();
                    addDemoNotification({
                      id: crypto.randomUUID(),
                      user_id: me.id,
                      type: "seller_application_resubmitted",
                      title: "Seller application resubmitted",
                      body: `${enquiry.business_name} is pending Super Admin review again.`,
                      link: "/become-seller",
                      is_read: false,
                      created_at: now,
                    });
                    addDemoNotification({
                      id: crypto.randomUUID(),
                      user_id: "demo-admin",
                      type: "seller_application_submitted",
                      title: "Seller application resubmitted",
                      body: `${enquiry.business_name} is ready for review again.`,
                      link: "/admin/applications",
                      is_read: false,
                      created_at: now,
                    });
                    toast.success("Application resubmitted");
                    void refetch();
                  }}
                >
                  Resubmit application
                </Button>
              ) : null}
            </section>
            <section className="rounded-xl border bg-card p-5 shadow-card">
              <h2 className="font-semibold">Application history</h2>
              <ol className="mt-4 space-y-3">
                {events?.map((event) => (
                  <li key={event.id} className="border-l-2 border-primary/30 pl-3">
                    <StatusBadge status={event.status} />
                    {event.note ? <p className="mt-1 text-sm text-muted-foreground">{event.note}</p> : null}
                    <p className="mt-1 text-xs text-muted-foreground">{new Date(event.created_at).toLocaleString()}</p>
                  </li>
                ))}
              </ol>
            </section>
            {enquiry.status === "info_requested" ? (
              <p className="text-sm text-muted-foreground">
                To update this application, use the existing application record while it is marked as information requested.
              </p>
            ) : null}
          </div>
        ) : (
          <form onSubmit={(event) => void submit(event)} className="grid gap-4 rounded-xl border bg-card p-5 shadow-card sm:grid-cols-2">
            <Field name="full_name" label="Full name">
              <Input name="full_name" defaultValue={me.profile?.full_name ?? ""} required />
            </Field>
            <Field name="business_name" label="Business or store name">
              <Input name="business_name" required />
            </Field>
            <Field name="email" label="Business email">
              <Input name="email" type="email" defaultValue={me.email} required />
            </Field>
            <Field name="phone" label="Phone number">
              <Input name="phone" defaultValue={me.profile?.phone ?? ""} required />
            </Field>
            <Field name="business_address" label="Business address" className="sm:col-span-2">
              <Textarea name="business_address" required />
            </Field>
            <Field name="product_category" label="Main product category">
              <Input name="product_category" required />
            </Field>
            <Field name="description" label="About your business" className="sm:col-span-2">
              <Textarea name="description" required />
            </Field>
            <Field name="documents" label="Private KYC documents" className="sm:col-span-2">
              <Input type="file" multiple accept=".pdf,.jpg,.jpeg,.png" onChange={(event) => void upload(event.target.files)} />
              {documents.length ? <p className="text-xs text-muted-foreground">{documents.length} document(s) uploaded privately</p> : null}
            </Field>
            <div className="sm:col-span-2">
              <Button type="submit" disabled={saving}>
                {saving ? "Submitting…" : "Submit application"}
              </Button>
            </div>
          </form>
        )}
      </div>
    </SiteLayout>
  );
}
