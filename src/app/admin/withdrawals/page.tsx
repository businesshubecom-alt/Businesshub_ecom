"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { withdrawalService } from "@/services/withdrawal.service";
import type { WithdrawalRequest } from "@/types";
import { fmtDateTime, inr, WALLET_BUCKET_LABELS } from "@/utils/format";
import { DataTable } from "@/components/common/DataTable";
import { PageHeader } from "@/components/common/States";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function AdminWithdrawalsPage() {
  const [requests, setRequests] = useState<WithdrawalRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [txnRef, setTxnRef] = useState("UTR-2026-9988");

  const load = async () => {
    setLoading(true);
    setRequests(await withdrawalService.listAllAdmin());
    setLoading(false);
  };

  useEffect(() => {
    void load();
  }, []);

  const handleDecision = async (id: string, status: "approved" | "rejected" | "paid") => {
    await withdrawalService.processWithdrawalAdmin(id, {
      status,
      ...(status === "paid" || status === "approved" ? { transactionRef: txnRef } : {}),
    });
    toast.success(`Withdrawal marked ${status}`);
    await load();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Withdrawal Management"
        description="Verify bank details, approve/reject payouts, and attach UTR transaction references"
        actions={
          <Input
            value={txnRef}
            onChange={(e) => setTxnRef(e.target.value)}
            placeholder="UTR / Transaction Ref"
            className="w-56"
          />
        }
      />

      <DataTable<WithdrawalRequest>
        rows={requests}
        rowKey={(w) => w.id}
        loading={loading}
        columns={[
          {
            header: "Requester",
            cell: (w) => (
              <div>
                <p className="font-semibold text-secondary">{w.userName}</p>
                <p className="text-xs text-muted-foreground">{fmtDateTime(w.requestedAt)}</p>
              </div>
            ),
          },
          { header: "Bucket", cell: (w) => <span className="text-xs">{WALLET_BUCKET_LABELS[w.sourceBucket]}</span> },
          {
            header: "Bank Info",
            cell: (w) => (
              <div className="text-xs">
                <p className="font-medium">{w.bankDetails.bankName} · {w.bankDetails.accountNumberMasked}</p>
                <p className="text-muted-foreground">IFSC: {w.bankDetails.ifscCode}</p>
              </div>
            ),
          },
          { header: "Amount", cell: (w) => <span className="font-bold text-secondary">{inr(w.amountPaise)}</span> },
          { header: "Status", cell: (w) => <StatusBadge status={w.status} /> },
          { header: "Txn Ref", cell: (w) => <span className="font-mono text-xs">{w.transactionRef ?? "—"}</span> },
          {
            header: "Actions",
            cell: (w) =>
              w.status === "pending" ? (
                <div className="flex flex-wrap gap-1.5">
                  <Button size="sm" onClick={() => void handleDecision(w.id, "paid")}>Approve & Mark Paid</Button>
                  <Button size="sm" variant="destructive" onClick={() => void handleDecision(w.id, "rejected")}>Reject</Button>
                </div>
              ) : (
                <span className="text-xs text-muted-foreground">Processed</span>
              ),
          },
        ]}
      />
    </div>
  );
}
