"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Award, Plus } from "lucide-react";
import { toast } from "sonner";
import type { z } from "zod";
import { adminService } from "@/services/admin.service";
import { contestSchema } from "@/validations/schemas";
import type { DailyContest } from "@/types";
import { errMsg, inr, rupeesToPaise } from "@/utils/format";
import { DataTable } from "@/components/common/DataTable";
import { PageHeader } from "@/components/common/States";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

type ContestValues = z.infer<typeof contestSchema>;

export default function AdminContestsPage() {
  const [contests, setContests] = useState<DailyContest[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);

  const { register, setValue, watch, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(contestSchema),
    defaultValues: {
      title: "",
      contestType: "daily_order_draw" as const,
      prizeDescription: "",
      prizeAmountRupees: 1000,
      eligibilityRule: "",
      contestDate: "2026-12-26",
    },
  });

  const load = async () => {
    setLoading(true);
    setContests(await adminService.listContests());
    setLoading(false);
  };

  useEffect(() => {
    void load();
  }, []);

  const onCreate = async (values: ContestValues) => {
    try {
      await adminService.createContest({
        title: values.title,
        contestType: values.contestType,
        prizeDescription: values.prizeDescription,
        prizeAmountPaise: rupeesToPaise(values.prizeAmountRupees),
        eligibilityRule: values.eligibilityRule,
        contestDate: values.contestDate,
      });
      toast.success("Daily Prize Contest created");
      setOpen(false);
      reset();
      await load();
    } catch (error) {
      toast.error(errMsg(error));
    }
  };

  const assignWinner = async (contestId: string) => {
    await adminService.finalizeContestWinner(contestId, "Aarav Mehta", "distributed");
    toast.success("Winner assigned & prize distributed");
    await load();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Daily Prize Contest Management"
        description="Configure daily contest rules, manage participants, publish winners, and track prize payouts"
        actions={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="size-4" /> Create Contest
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create Daily Prize Contest</DialogTitle>
              </DialogHeader>
              <form onSubmit={(e) => void handleSubmit(onCreate)(e)} className="space-y-3">
                <div className="space-y-1">
                  <Label>Contest Title</Label>
                  <Input {...register("title")} />
                  {errors.title ? <p className="text-xs text-destructive">{errors.title.message}</p> : null}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label>Contest Type</Label>
                    <Select value={watch("contestType")} onValueChange={(v) => setValue("contestType", v as ContestValues["contestType"])}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="daily_order_draw">Daily Order Draw</SelectItem>
                        <SelectItem value="top_referrer">Top Referrer Sprint</SelectItem>
                        <SelectItem value="special_product_buyer">Special Product Buyer</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label>Contest Date</Label>
                    <Input type="date" {...register("contestDate")} />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label>Prize Pool (₹)</Label>
                    <Input type="number" min="1" {...register("prizeAmountRupees")} />
                  </div>
                  <div className="space-y-1">
                    <Label>Prize Label</Label>
                    <Input {...register("prizeDescription")} placeholder="₹1,000 Wallet Bonus" />
                  </div>
                </div>
                <div className="space-y-1">
                  <Label>Eligibility Rules</Label>
                  <Textarea rows={2} {...register("eligibilityRule")} />
                  {errors.eligibilityRule ? <p className="text-xs text-destructive">{errors.eligibilityRule.message}</p> : null}
                </div>
                <Button type="submit" className="w-full" disabled={isSubmitting}>
                  {isSubmitting ? "Creating..." : "Publish Contest"}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        }
      />

      <DataTable<DailyContest>
        rows={contests}
        rowKey={(c) => c.id}
        loading={loading}
        columns={[
          {
            header: "Contest",
            cell: (c) => (
              <div>
                <p className="font-semibold text-secondary">{c.title}</p>
                <p className="text-xs text-muted-foreground">{c.eligibilityRule}</p>
              </div>
            ),
          },
          { header: "Prize", cell: (c) => <span className="font-bold text-primary">{inr(c.prizeAmountPaise)}</span> },
          { header: "Participants", cell: (c) => c.participantsCount },
          { header: "Status", cell: (c) => <StatusBadge status={c.status} /> },
          { header: "Winner", cell: (c) => c.winnerName ?? "Pending draw" },
          { header: "Payout", cell: (c) => <StatusBadge status={c.prizeDistributionStatus} /> },
          {
            header: "Action",
            cell: (c) =>
              c.status !== "completed" ? (
                <Button size="sm" onClick={() => void assignWinner(c.id)}>
                  <Award className="size-3.5" /> Draw Winner
                </Button>
              ) : (
                <span className="text-xs text-muted-foreground">Completed</span>
              ),
          },
        ]}
      />
    </div>
  );
}
