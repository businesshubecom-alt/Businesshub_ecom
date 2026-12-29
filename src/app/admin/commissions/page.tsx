"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import type { z } from "zod";
import { commissionService } from "@/services/commission.service";
import { commissionConfigSchema } from "@/validations/schemas";
import type { CommissionRecord } from "@/types";
import { errMsg, fmtDate, inr } from "@/utils/format";
import { DataTable } from "@/components/common/DataTable";
import { LoadingSkeleton, PageHeader } from "@/components/common/States";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type CommissionValues = z.infer<typeof commissionConfigSchema>;

export default function AdminCommissionsPage() {
  const [records, setRecords] = useState<CommissionRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const {
    register,
    watch,
    reset,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(commissionConfigSchema),
    defaultValues: { level1Percent: 10, level2Percent: 5, level3Percent: 5, lockDays: 7 },
  });

  useEffect(() => {
    void Promise.all([commissionService.getConfig(), commissionService.listRecords()]).then(([cfg, recs]) => {
      reset({
        level1Percent: cfg.level1Percent,
        level2Percent: cfg.level2Percent,
        level3Percent: cfg.level3Percent,
        lockDays: cfg.lockDays,
      });
      setRecords(recs);
      setLoading(false);
    });
  }, [reset]);

  const l1 = Number(watch("level1Percent") || 0);
  const l2 = Number(watch("level2Percent") || 0);
  const l3 = Number(watch("level3Percent") || 0);
  const total = l1 + l2 + l3;

  const onSave = async (values: CommissionValues) => {
    try {
      await commissionService.updateConfig(values);
      toast.success("3-Level commission configuration saved");
    } catch (error) {
      toast.error(errMsg(error));
    }
  };

  if (loading) return <LoadingSkeleton rows={5} />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="3-Level Membership Commission Configuration"
        description="Configure Level 1 (10%), Level 2 (5%), Level 3 (5%) = 20% total commission pool & audit payouts"
      />

      <form onSubmit={(e) => void handleSubmit(onSave)(e)} className="rounded-xl border bg-card p-6 shadow-card">
        <div className="grid gap-4 sm:grid-cols-4">
          <div className="space-y-1">
            <Label>Level 1 (%)</Label>
            <Input type="number" step="0.5" {...register("level1Percent")} />
          </div>
          <div className="space-y-1">
            <Label>Level 2 (%)</Label>
            <Input type="number" step="0.5" {...register("level2Percent")} />
          </div>
          <div className="space-y-1">
            <Label>Level 3 (%)</Label>
            <Input type="number" step="0.5" {...register("level3Percent")} />
            {errors.level3Percent ? <p className="text-xs text-destructive">{errors.level3Percent.message}</p> : null}
          </div>
          <div className="space-y-1">
            <Label>Commission Lock (Days)</Label>
            <Input type="number" min="0" {...register("lockDays")} />
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-4">
          <p className="text-sm font-semibold text-secondary">
            Configured Total Pool:{" "}
            <span className={total === 20 ? "text-success" : "text-destructive"}>{total}%</span> (Target: 20%)
          </p>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Saving..." : "Save Commission Rules"}
          </Button>
        </div>
      </form>

      <DataTable<CommissionRecord>
        rows={records}
        rowKey={(c) => c.id}
        columns={[
          { header: "Reference", cell: (c) => <span className="font-mono text-xs">{c.transactionRef}</span> },
          { header: "Beneficiary", cell: (c) => <span className="font-semibold text-secondary">{c.beneficiaryName}</span> },
          { header: "Source Member", cell: (c) => c.sourceUserName },
          { header: "Level / Rate", cell: (c) => `L${c.level} · ${c.ratePercent}%` },
          { header: "Amount", cell: (c) => <span className="font-bold text-secondary">{inr(c.amountPaise)}</span> },
          { header: "Status", cell: (c) => <StatusBadge status={c.status} /> },
          { header: "Eligible", cell: (c) => fmtDate(c.eligibleAt) },
        ]}
      />
    </div>
  );
}
