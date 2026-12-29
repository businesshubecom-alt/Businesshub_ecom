"use client";

import { useEffect, useState, type FormEvent } from "react";
import { FileCheck2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks";
import { vendorService } from "@/services/vendor.service";
import type { Vendor } from "@/types";
import { errMsg } from "@/utils/format";
import { LoadingSkeleton, PageHeader } from "@/components/common/States";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export default function VendorKycPage() {
  const { user } = useAuth();
  const [vendor, setVendor] = useState<Vendor | null>(null);
  const [loading, setLoading] = useState(true);
  const [storeName, setStoreName] = useState("");
  const [city, setCity] = useState("");
  const [address, setAddress] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const load = async () => {
    setLoading(true);
    const v = await vendorService.getMyVendorProfile();
    setVendor(v);
    setLoading(false);
  };

  useEffect(() => {
    void load();
  }, []);

  const apply = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const created = await vendorService.applyAsVendor({
        storeName,
        storeDescription: description,
        contactEmail: user?.email ?? "",
        contactPhone: user?.phone ?? "",
        address,
        city,
      });
      setVendor(created);
      toast.success("Vendor application & KYC submitted for Admin review");
    } catch (error) {
      toast.error(errMsg(error));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSkeleton rows={4} />;

  return (
    <div className="space-y-6">
      <PageHeader title="Vendor KYC & Approval Status" description="Admin verification is required before store & product tools unlock" />

      {vendor ? (
        <div className="space-y-4 rounded-xl border bg-card p-6 shadow-card">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4">
            <div>
              <p className="text-xs text-muted-foreground">Store Name</p>
              <h2 className="text-lg font-bold text-secondary">{vendor.storeName}</h2>
            </div>
            <StatusBadge status={vendor.approvalStatus} />
          </div>
          {vendor.rejectionReason ? (
            <p className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
              Rejection reason: {vendor.rejectionReason}
            </p>
          ) : null}
          <div>
            <p className="mb-2 text-sm font-semibold text-secondary">Submitted KYC Documents</p>
            {vendor.kycDocuments.length ? (
              <ul className="space-y-2">
                {vendor.kycDocuments.map((doc) => (
                  <li key={doc.id} className="flex items-center justify-between rounded-lg border px-3 py-2 text-sm">
                    <span className="inline-flex items-center gap-2 font-medium">
                      <FileCheck2 className="size-4 text-primary" /> {doc.name}
                    </span>
                    <StatusBadge status={doc.verified ? "approved" : "pending"} text={doc.verified ? "Verified" : "Under Review"} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">No documents uploaded yet.</p>
            )}
          </div>
        </div>
      ) : (
        <form onSubmit={(e) => void apply(e)} className="grid gap-4 rounded-xl border bg-card p-6 shadow-card sm:grid-cols-2">
          <div className="space-y-1">
            <Label>Store Name</Label>
            <Input value={storeName} onChange={(e) => setStoreName(e.target.value)} required />
          </div>
          <div className="space-y-1">
            <Label>City</Label>
            <Input value={city} onChange={(e) => setCity(e.target.value)} required />
          </div>
          <div className="space-y-1 sm:col-span-2">
            <Label>Business Address</Label>
            <Input value={address} onChange={(e) => setAddress(e.target.value)} required />
          </div>
          <div className="space-y-1 sm:col-span-2">
            <Label>Store Description & Product Categories</Label>
            <Textarea value={description} onChange={(e) => setDescription(e.target.value)} required />
          </div>
          <div className="sm:col-span-2">
            <Button type="submit" disabled={submitting}>
              {submitting ? "Submitting..." : "Submit Vendor Application"}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
