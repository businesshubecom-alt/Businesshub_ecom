"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Clock, FileCheck2, ShieldAlert, XCircle } from "lucide-react";
import { toast } from "sonner";
import { vendorService, type VendorAccountStatusResponse } from "@/services/vendor.service";
import { errMsg } from "@/utils/format";
import { LoadingSkeleton, PageHeader } from "@/components/common/States";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";

export default function VendorKycStatusPage() {
  const [status, setStatus] = useState<VendorAccountStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await vendorService.getAccountStatus();
        if (active) setStatus(res);
      } catch (error) {
        if (active) toast.error(errMsg(error));
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  if (loading) return <LoadingSkeleton rows={4} />;

  const accountStatus = status?.accountStatus ?? "pending_kyc";

  return (
    <div className="space-y-6">
      <PageHeader
        title="Vendor Account & KYC Status"
        description={status?.storeName ? `Store: ${status.storeName}` : "Track your onboarding and verification progress"}
      />

      <div className="rounded-2xl border bg-card p-6 shadow-card sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-5">
          <div className="flex items-center gap-3">
            {accountStatus === "approved" ? (
              <CheckCircle2 className="size-9 text-success" />
            ) : accountStatus === "under_review" ? (
              <Clock className="size-9 text-warning" />
            ) : accountStatus === "rejected" || accountStatus === "suspended" || accountStatus === "inactive" ? (
              <XCircle className="size-9 text-destructive" />
            ) : (
              <FileCheck2 className="size-9 text-primary" />
            )}
            <div>
              <h2 className="text-lg font-bold text-secondary">
                {accountStatus === "approved"
                  ? "Store Approved"
                  : accountStatus === "under_review"
                    ? "KYC Under Admin Review"
                    : accountStatus === "rejected"
                      ? "KYC Application Rejected"
                      : accountStatus === "suspended"
                        ? "Vendor Account Suspended"
                        : accountStatus === "inactive"
                          ? "Vendor Account Inactive"
                          : "KYC Submission Pending"}
              </h2>
              <p className="text-xs text-muted-foreground">
                Current KYC status: <span className="font-semibold">{status?.kycStatus ?? "pending_kyc"}</span>
              </p>
            </div>
          </div>
          <StatusBadge status={accountStatus} />
        </div>

        <div className="mt-5 space-y-3 text-sm text-muted-foreground">
          {accountStatus === "pending_kyc" ? (
            <p>
              Submit your business PAN, optional GSTIN, bank details, and supporting documents to unlock full Vendor
              Central access.
            </p>
          ) : null}
          {accountStatus === "under_review" ? (
            <p>
              Our admin team is reviewing your KYC submission. Editing is temporarily locked until the review is
              complete.
            </p>
          ) : null}
          {accountStatus === "rejected" ? (
            <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-destructive">
              <p className="font-semibold">Rejection Reason</p>
              <p className="mt-1 text-sm">{status?.rejectionReason || "Please review and resubmit your documents."}</p>
            </div>
          ) : null}
          {accountStatus === "suspended" ? (
            <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-destructive">
              <ShieldAlert className="mt-0.5 size-4 shrink-0" />
              <p>Protected vendor operations are currently blocked. Please contact Bzness Hub support.</p>
            </div>
          ) : null}
          {accountStatus === "approved" ? (
            <p>Your store is approved and active. You have full access to products, orders, earnings, and reports.</p>
          ) : null}
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          {accountStatus === "approved" ? (
            <Button asChild>
              <Link href="/vendor/dashboard">Go to Vendor Dashboard</Link>
            </Button>
          ) : null}
          {accountStatus === "pending_kyc" || accountStatus === "rejected" ? (
            <Button asChild>
              <Link href="/vendor/kyc">
                {accountStatus === "rejected" ? "Update & Resubmit KYC" : "Submit KYC Documents"}
              </Link>
            </Button>
          ) : null}
          <Button asChild variant="outline">
            <Link href="/">Back to Marketplace</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
