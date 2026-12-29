"use client";

import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { adminService } from "@/services/admin.service";
import { walletService } from "@/services/wallet.service";
import type { User, WalletBalances, WalletBucketKey } from "@/types";
import { errMsg, inr, rupeesToPaise, WALLET_BUCKET_LABELS } from "@/utils/format";
import { DataTable } from "@/components/common/DataTable";
import { PageHeader } from "@/components/common/States";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export default function AdminWalletsPage() {
  const [wallets, setWallets] = useState<WalletBalances[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [adjustOpen, setAdjustOpen] = useState(false);
  const [targetUserId, setTargetUserId] = useState("user-cust-1");
  const [bucket, setBucket] = useState<WalletBucketKey>("customerFunded");
  const [deltaRupees, setDeltaRupees] = useState("100");
  const [reason, setReason] = useState("");

  const load = async () => {
    setLoading(true);
    const [w, u] = await Promise.all([walletService.listAllWalletsAdmin(), adminService.listUsers()]);
    setWallets(w);
    setUsers(u);
    setLoading(false);
  };

  useEffect(() => {
    void load();
  }, []);

  const handleAdjust = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await walletService.adjustWalletAdmin({
        userId: targetUserId,
        bucket,
        deltaPaise: rupeesToPaise(deltaRupees),
        reason,
      });
      toast.success("Wallet bucket adjusted & logged");
      setAdjustOpen(false);
      setReason("");
      await load();
    } catch (error) {
      toast.error(errMsg(error));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Segregated Wallet Governance"
        description="Inspect all 6 wallet buckets per user and perform audited manual adjustments"
        actions={
          <Dialog open={adjustOpen} onOpenChange={setAdjustOpen}>
            <DialogTrigger asChild>
              <Button>Adjust Wallet Bucket</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Audited Wallet Adjustment</DialogTitle>
              </DialogHeader>
              <form onSubmit={(e) => void handleAdjust(e)} className="space-y-3">
                <div className="space-y-1">
                  <Label>User</Label>
                  <Select value={targetUserId} onValueChange={setTargetUserId}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {users.map((u) => (
                        <SelectItem key={u.id} value={u.id}>{u.fullName} ({u.email})</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label>Wallet Bucket</Label>
                  <Select value={bucket} onValueChange={(v) => setBucket(v as WalletBucketKey)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {(Object.keys(WALLET_BUCKET_LABELS) as WalletBucketKey[]).map((key) => (
                        <SelectItem key={key} value={key}>{WALLET_BUCKET_LABELS[key]}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label>Delta Amount (₹, negative to debit)</Label>
                  <Input type="number" value={deltaRupees} onChange={(e) => setDeltaRupees(e.target.value)} required />
                </div>
                <div className="space-y-1">
                  <Label>Audit Reason</Label>
                  <Input value={reason} onChange={(e) => setReason(e.target.value)} required />
                </div>
                <Button type="submit" className="w-full">Apply Adjustment</Button>
              </form>
            </DialogContent>
          </Dialog>
        }
      />

      <DataTable<WalletBalances>
        rows={wallets}
        rowKey={(w) => w.userId}
        loading={loading}
        columns={[
          {
            header: "Account",
            cell: (w) => users.find((u) => u.id === w.userId)?.fullName ?? w.userId,
          },
          { header: "Customer Funded", cell: (w) => inr(w.customerFundedPaise) },
          { header: "₹50 Ref Credit", cell: (w) => inr(w.referralRewardCreditPaise) },
          { header: "Locked Comm.", cell: (w) => inr(w.lockedCommissionPaise) },
          { header: "Withdrawable Comm.", cell: (w) => inr(w.withdrawableCommissionPaise) },
          { header: "Vendor Earnings", cell: (w) => inr(w.vendorEarningsPaise) },
          { header: "Pending Settle", cell: (w) => inr(w.pendingSettlementsPaise) },
        ]}
      />
    </div>
  );
}
