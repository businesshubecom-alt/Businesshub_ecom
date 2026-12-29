"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowDownToLine, Clock, Gift, Lock, Plus, Store, Wallet } from "lucide-react";
import { toast } from "sonner";
import type { z } from "zod";
import { useAppDispatch, useAppSelector } from "@/hooks";
import { walletService } from "@/services/wallet.service";
import { withdrawalService } from "@/services/withdrawal.service";
import { fetchMyWallet } from "@/store/slices/walletSlice";
import { bankDetailsSchema, withdrawalRequestSchema } from "@/validations/schemas";
import type { WalletTransaction, WithdrawalRequest } from "@/types";
import { errMsg, fmtDateTime, inr, rupeesToPaise, WALLET_BUCKET_LABELS } from "@/utils/format";
import { DataTable } from "@/components/common/DataTable";
import { LoadingSkeleton, PageHeader, StatCard } from "@/components/common/States";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type WithdrawForm = z.infer<typeof withdrawalRequestSchema> & z.infer<typeof bankDetailsSchema>;

export default function WalletPage() {
  const dispatch = useAppDispatch();
  const { balances, transactions, withdrawals, loading } = useAppSelector((s) => s.wallet);
  const [addMoneyOpen, setAddMoneyOpen] = useState(false);
  const [topupAmount, setTopupAmount] = useState("1000");
  const [withdrawOpen, setWithdrawOpen] = useState(false);

  const combinedSchema = withdrawalRequestSchema.merge(bankDetailsSchema);
  const {
    register,
    setValue,
    watch,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(combinedSchema),
    defaultValues: {
      sourceBucket: "withdrawableCommission" as const,
      amountRupees: 500,
      accountHolderName: "",
      accountNumber: "",
      ifscCode: "",
      bankName: "",
      upiId: "",
    },
  });

  useEffect(() => {
    void dispatch(fetchMyWallet());
  }, [dispatch]);

  const handleAddMoney = async () => {
    const amountPaise = rupeesToPaise(topupAmount);
    if (!Number.isFinite(amountPaise) || amountPaise < 10000) {
      toast.error("Minimum add money amount is ₹100");
      return;
    }
    try {
      const res = await walletService.initiateAddMoney(amountPaise);
      toast.info(res.message);
      setAddMoneyOpen(false);
    } catch (error) {
      toast.error(errMsg(error));
    }
  };

  const onRequestWithdrawal = async (values: WithdrawForm) => {
    try {
      await withdrawalService.requestWithdrawal({
        sourceBucket: values.sourceBucket,
        amountPaise: rupeesToPaise(values.amountRupees),
        bankDetails: {
          accountHolderName: values.accountHolderName,
          accountNumberMasked: `XXXX XXXX ${values.accountNumber.slice(-4)}`,
          ifscCode: values.ifscCode,
          bankName: values.bankName,
          ...(values.upiId ? { upiId: values.upiId } : {}),
        },
      });
      toast.success("Withdrawal request submitted for Admin review");
      setWithdrawOpen(false);
      reset();
      await dispatch(fetchMyWallet());
    } catch (error) {
      toast.error(errMsg(error));
    }
  };

  if (loading && !balances) return <LoadingSkeleton rows={5} />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Segregated Wallet Ecosystem"
        description="Each balance bucket follows distinct usage, lock-in, and withdrawal rules."
        actions={
          <div className="flex flex-wrap gap-2">
            <Dialog open={addMoneyOpen} onOpenChange={setAddMoneyOpen}>
              <DialogTrigger asChild>
                <Button size="sm" variant="outline">
                  <Plus className="size-4" /> Add Money
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add Money to Customer-Funded Wallet</DialogTitle>
                </DialogHeader>
                <div className="space-y-3">
                  <Label htmlFor="topup-amt">Amount (₹)</Label>
                  <Input id="topup-amt" type="number" min="100" value={topupAmount} onChange={(e) => setTopupAmount(e.target.value)} />
                  <p className="text-xs text-muted-foreground">
                    Funds added here stay strictly in your Customer-Funded Wallet for purchases.
                  </p>
                  <Button className="w-full" onClick={() => void handleAddMoney()}>
                    Continue to Payment Gateway
                  </Button>
                </div>
              </DialogContent>
            </Dialog>

            <Dialog open={withdrawOpen} onOpenChange={setWithdrawOpen}>
              <DialogTrigger asChild>
                <Button size="sm">
                  <ArrowDownToLine className="size-4" /> Request Withdrawal
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-lg">
                <DialogHeader>
                  <DialogTitle>Request Bank / UPI Withdrawal</DialogTitle>
                </DialogHeader>
                <form onSubmit={(e) => void handleSubmit(onRequestWithdrawal)(e)} className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label>Source Bucket</Label>
                    <Select
                      value={watch("sourceBucket")}
                      onValueChange={(v) => setValue("sourceBucket", v as "withdrawableCommission" | "vendorEarnings")}
                    >
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="withdrawableCommission">Withdrawable Commissions</SelectItem>
                        <SelectItem value="vendorEarnings">Vendor Earnings</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label>Amount (₹)</Label>
                    <Input type="number" min="100" {...register("amountRupees")} />
                    {errors.amountRupees ? <p className="text-xs text-destructive">{errors.amountRupees.message}</p> : null}
                  </div>
                  <div className="space-y-1">
                    <Label>Account Holder Name</Label>
                    <Input {...register("accountHolderName")} />
                    {errors.accountHolderName ? <p className="text-xs text-destructive">{errors.accountHolderName.message}</p> : null}
                  </div>
                  <div className="space-y-1">
                    <Label>Bank Name</Label>
                    <Input {...register("bankName")} />
                    {errors.bankName ? <p className="text-xs text-destructive">{errors.bankName.message}</p> : null}
                  </div>
                  <div className="space-y-1">
                    <Label>Account Number</Label>
                    <Input {...register("accountNumber")} />
                    {errors.accountNumber ? <p className="text-xs text-destructive">{errors.accountNumber.message}</p> : null}
                  </div>
                  <div className="space-y-1">
                    <Label>IFSC Code</Label>
                    <Input placeholder="HDFC0001234" {...register("ifscCode")} />
                    {errors.ifscCode ? <p className="text-xs text-destructive">{errors.ifscCode.message}</p> : null}
                  </div>
                  <div className="space-y-1 sm:col-span-2">
                    <Label>UPI ID (Optional)</Label>
                    <Input placeholder="name@bank" {...register("upiId")} />
                  </div>
                  <div className="sm:col-span-2">
                    <Button type="submit" className="w-full" disabled={isSubmitting}>
                      {isSubmitting ? "Submitting..." : "Submit Withdrawal Request"}
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        }
      />

      {/* 6 Strictly Segregated Balance Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          icon={Wallet}
          label="1. Customer-Funded Wallet"
          value={inr(balances?.customerFundedPaise ?? 0)}
          hint="For marketplace purchases; non-interchangeable with commissions"
          accent="secondary"
        />
        <StatCard
          icon={Gift}
          label="2. Referral Reward Balance"
          value={inr(balances?.referralRewardCreditPaise ?? 0)}
          hint="₹50 restricted purchase credit; not withdrawable as cash"
          accent="primary"
        />
        <StatCard
          icon={Lock}
          label="3. Locked Membership Commissions"
          value={inr(balances?.lockedCommissionPaise ?? 0)}
          hint="Awaiting hold/return window before unlock"
          accent="warning"
        />
        <StatCard
          icon={ArrowDownToLine}
          label="4. Withdrawable Commissions"
          value={inr(balances?.withdrawableCommissionPaise ?? 0)}
          hint="Eligible for bank withdrawal"
          accent="success"
        />
        <StatCard
          icon={Store}
          label="5. Vendor Earnings"
          value={inr(balances?.vendorEarningsPaise ?? 0)}
          hint="Settled vendor store proceeds"
          accent="success"
        />
        <StatCard
          icon={Clock}
          label="6. Pending Settlements"
          value={inr(balances?.pendingSettlementsPaise ?? 0)}
          hint="In-transit order payouts awaiting delivery confirmation"
          accent="warning"
        />
      </div>

      {/* Transaction History */}
      <section>
        <h2 className="mb-3 text-lg font-bold text-secondary">Transaction History</h2>
        <DataTable<WalletTransaction>
          rows={transactions}
          rowKey={(t) => t.id}
          columns={[
            { header: "Ref", cell: (t) => <span className="font-mono text-xs">{t.referenceId}</span> },
            { header: "Wallet Bucket", cell: (t) => <span className="text-xs font-semibold text-secondary">{WALLET_BUCKET_LABELS[t.bucket]}</span> },
            { header: "Description", cell: (t) => t.description },
            { header: "Amount", cell: (t) => <span className="font-bold">{inr(t.amountPaise)}</span> },
            { header: "Status", cell: (t) => <StatusBadge status={t.status} /> },
            { header: "Date", cell: (t) => fmtDateTime(t.createdAt) },
          ]}
        />
      </section>

      {/* Withdrawal History */}
      <section>
        <h2 className="mb-3 text-lg font-bold text-secondary">Withdrawal Requests & Status</h2>
        <DataTable<WithdrawalRequest>
          rows={withdrawals}
          rowKey={(w) => w.id}
          columns={[
            { header: "Requested", cell: (w) => fmtDateTime(w.requestedAt) },
            { header: "Source Bucket", cell: (w) => WALLET_BUCKET_LABELS[w.sourceBucket] },
            { header: "Bank", cell: (w) => `${w.bankDetails.bankName} (${w.bankDetails.accountNumberMasked})` },
            { header: "Amount", cell: (w) => <span className="font-bold text-secondary">{inr(w.amountPaise)}</span> },
            { header: "Status", cell: (w) => <StatusBadge status={w.status} /> },
            { header: "Reference", cell: (w) => <span className="font-mono text-xs">{w.transactionRef ?? "—"}</span> },
          ]}
        />
      </section>
    </div>
  );
}
