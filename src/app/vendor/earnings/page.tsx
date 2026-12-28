"use client";

import { useEffect, useState } from "react";
import { Clock, IndianRupee, Wallet } from "lucide-react";
import { vendorService } from "@/services/vendor.service";
import { walletService } from "@/services/wallet.service";
import type { VendorSettlement, WalletBalances } from "@/types";
import { fmtDate, inr } from "@/utils/format";
import { DataTable } from "@/components/common/DataTable";
import { LoadingSkeleton, PageHeader, StatCard } from "@/components/common/States";
import { StatusBadge } from "@/components/common/StatusBadge";

export default function VendorEarningsPage() {
  const [settlements, setSettlements] = useState<VendorSettlement[]>([]);
  const [balances, setBalances] = useState<WalletBalances | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void Promise.all([vendorService.getMyVendorProfile(), walletService.getMyWallet()]).then(async ([v, w]) => {
      setBalances(w.balances);
      if (v) {
        setSettlements(await vendorService.getSettlements(v.id));
      }
      setLoading(false);
    });
  }, []);

  if (loading) return <LoadingSkeleton rows={4} />;

  const settledTotal = settlements
    .filter((s) => s.status === "settled")
    .reduce((sum, s) => sum + s.netAmountPaise, 0);

  return (
    <div className="space-y-6">
      <PageHeader title="Vendor Earnings & Settlements" description="Track settled payouts, platform fees, and pending settlements" />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard icon={Wallet} label="Available Vendor Earnings" value={inr(balances?.vendorEarningsPaise ?? 0)} accent="success" />
        <StatCard icon={Clock} label="Pending Settlements" value={inr(balances?.pendingSettlementsPaise ?? 0)} accent="warning" />
        <StatCard icon={IndianRupee} label="Total Settled to Date" value={inr(settledTotal)} accent="secondary" />
      </div>

      <DataTable<VendorSettlement>
        rows={settlements}
        rowKey={(s) => s.id}
        columns={[
          { header: "Sub-Order", cell: (s) => <span className="font-semibold text-secondary">{s.orderNumber}</span> },
          { header: "Gross", cell: (s) => inr(s.grossAmountPaise) },
          { header: "Platform Fee", cell: (s) => inr(s.platformFeePaise) },
          { header: "Net Payout", cell: (s) => <span className="font-bold text-secondary">{inr(s.netAmountPaise)}</span> },
          { header: "Status", cell: (s) => <StatusBadge status={s.status} /> },
          { header: "Reference", cell: (s) => <span className="font-mono text-xs">{s.referenceId ?? "—"}</span> },
          { header: "Date", cell: (s) => fmtDate(s.settledAt ?? s.createdAt) },
        ]}
      />
    </div>
  );
}
