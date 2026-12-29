"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { adminService } from "@/services/admin.service";
import type { Vendor } from "@/types";
import { errMsg, fmtDate, fmtDateTime, inr } from "@/utils/format";
import { DataTable } from "@/components/common/DataTable";
import { PageHeader } from "@/components/common/States";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export default function AdminVendorsPage() {
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Vendor | null>(null);
  const [rejectTarget, setRejectTarget] = useState<Vendor | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [busy, setBusy] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      setVendors(await adminService.listVendors());
    } catch (error) {
      toast.error(errMsg(error));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const approve = async (id: string) => {
    setBusy(true);
    try {
      await adminService.approveVendor(id);
      toast.success("Vendor approved");
      await load();
    } catch (error) {
      toast.error(errMsg(error));
    } finally {
      setBusy(false);
    }
  };

  const confirmReject = async () => {
    if (!rejectTarget) return;
    if (!rejectReason.trim()) {
      toast.error("Please enter a mandatory rejection reason.");
      return;
    }
    setBusy(true);
    try {
      await adminService.rejectVendor(rejectTarget.id, rejectReason.trim());
      toast.success("Vendor rejected");
      setRejectTarget(null);
      setRejectReason("");
      await load();
    } catch (error) {
      toast.error(errMsg(error));
    } finally {
      setBusy(false);
    }
  };

  const toggleSuspend = async (vendor: Vendor) => {
    const isSuspended = vendor.accountStatus === "suspended";
    setBusy(true);
    try {
      await adminService.suspendVendor(vendor.id, !isSuspended);
      toast.success(isSuspended ? "Vendor reactivated" : "Vendor suspended");
      await load();
    } catch (error) {
      toast.error(errMsg(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Vendor & KYC Management"
        description="Review vendor registrations, verify KYC documents, approve/reject with reasons, and suspend/reactivate accounts"
      />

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
                <p className="text-xs text-muted-foreground">
                  {v.vendorCode} · {v.city} · Joined {fmtDate(v.createdAt)}
                </p>
              </div>
            ),
          },
          {
            header: "KYC",
            cell: (v) => (
              <div className="space-y-1 text-xs">
                <StatusBadge status={v.kycStatus ?? v.approvalStatus} />
                <p className="text-muted-foreground">{v.kycDocuments.length} doc(s)</p>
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
          { header: "Account Status", cell: (v) => <StatusBadge status={v.accountStatus} /> },
          {
            header: "Actions",
            cell: (v) => (
              <div className="flex flex-wrap gap-1.5">
                <Button size="sm" variant="outline" onClick={() => setSelected(v)}>
                  Review
                </Button>
                {v.accountStatus !== "approved" && v.accountStatus !== "suspended" ? (
                  <Button size="sm" disabled={busy} onClick={() => void approve(v.id)}>
                    Approve
                  </Button>
                ) : null}
                {v.accountStatus !== "rejected" && v.accountStatus !== "suspended" ? (
                  <Button size="sm" variant="destructive" disabled={busy} onClick={() => setRejectTarget(v)}>
                    Reject
                  </Button>
                ) : null}
                <Button size="sm" variant="secondary" disabled={busy} onClick={() => void toggleSuspend(v)}>
                  {v.accountStatus === "suspended" ? "Reactivate" : "Suspend"}
                </Button>
              </div>
            ),
          },
        ]}
      />

      <Dialog open={Boolean(selected)} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>{selected?.storeName ?? "Vendor Details"}</DialogTitle>
          </DialogHeader>
          {selected ? (
            <div className="space-y-4 text-sm">
              <div className="grid gap-2 sm:grid-cols-2">
                <p><span className="text-muted-foreground">Code:</span> {selected.vendorCode}</p>
                <p><span className="text-muted-foreground">Business Type:</span> {selected.businessType ?? "—"}</p>
                <p><span className="text-muted-foreground">Email:</span> {selected.contactEmail}</p>
                <p><span className="text-muted-foreground">Phone:</span> {selected.contactPhone}</p>
                <p><span className="text-muted-foreground">PAN:</span> {selected.panNumber ?? "Not submitted"}</p>
                <p><span className="text-muted-foreground">GST:</span> {selected.gstNumber ?? "N/A"}</p>
                <p className="sm:col-span-2">
                  <span className="text-muted-foreground">Bank:</span>{" "}
                  {selected.bankDetails
                    ? `${selected.bankDetails.bankName} · ${selected.bankDetails.accountNumberMasked} · ${selected.bankDetails.ifscCode}`
                    : "Not submitted"}
                </p>
              </div>
              {selected.approvalHistory && selected.approvalHistory.length > 0 ? (
                <div className="border-t pt-3">
                  <p className="mb-2 font-semibold text-secondary">Approval History</p>
                  <ul className="space-y-1.5 text-xs">
                    {selected.approvalHistory.map((h, i) => (
                      <li key={`${h.timestamp}-${i}`} className="flex flex-wrap justify-between gap-2 rounded bg-muted/50 px-2.5 py-1.5">
                        <span className="font-medium">{h.action} ({h.status})</span>
                        <span className="text-muted-foreground">{fmtDateTime(h.timestamp)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(rejectTarget)} onOpenChange={(open) => !open && setRejectTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject {rejectTarget?.storeName}</DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="rejectReason">Rejection Reason (Mandatory)</Label>
            <Textarea
              id="rejectReason"
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Explain why the KYC application is being rejected..."
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectTarget(null)}>Cancel</Button>
            <Button variant="destructive" disabled={busy} onClick={() => void confirmReject()}>
              Confirm Rejection
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
