"use client";

import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { membershipService } from "@/services/membership.service";
import type { MembershipPlan } from "@/types";
import { inr, rupeesToPaise } from "@/utils/format";
import { DataTable } from "@/components/common/DataTable";
import { PageHeader } from "@/components/common/States";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export default function AdminMembershipsPage() {
  const [plans, setPlans] = useState<MembershipPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [price, setPrice] = useState("999");
  const [days, setDays] = useState("180");
  const [description, setDescription] = useState("");
  const [benefits, setBenefits] = useState("");

  const load = async () => {
    setLoading(true);
    setPlans(await membershipService.listPlans());
    setLoading(false);
  };

  useEffect(() => {
    void load();
  }, []);

  const createPlan = async (e: FormEvent) => {
    e.preventDefault();
    await membershipService.createPlan({
      name,
      description,
      pricePaise: rupeesToPaise(price),
      durationDays: Number(days),
      benefits: benefits.split("\n").map((b) => b.trim()).filter(Boolean),
      isActive: true,
    });
    setName("");
    setDescription("");
    setBenefits("");
    toast.success("Membership plan created");
    await load();
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Membership Management" description="Configure membership plans, pricing, validity, and benefits" />

      <div className="grid gap-6 lg:grid-cols-[340px_minmax(0,1fr)]">
        <form onSubmit={(e) => void createPlan(e)} className="h-fit space-y-3 rounded-xl border bg-card p-5 shadow-card">
          <h2 className="font-bold text-secondary">Create Plan</h2>
          <div className="space-y-1"><Label>Plan Name</Label><Input value={name} onChange={(e) => setName(e.target.value)} required /></div>
          <div className="space-y-1"><Label>Price (₹)</Label><Input type="number" min="1" value={price} onChange={(e) => setPrice(e.target.value)} required /></div>
          <div className="space-y-1"><Label>Validity (Days)</Label><Input type="number" min="1" value={days} onChange={(e) => setDays(e.target.value)} required /></div>
          <div className="space-y-1"><Label>Description</Label><Textarea value={description} onChange={(e) => setDescription(e.target.value)} required /></div>
          <div className="space-y-1"><Label>Benefits (one per line)</Label><Textarea value={benefits} onChange={(e) => setBenefits(e.target.value)} rows={3} /></div>
          <Button type="submit" className="w-full">Save Membership Plan</Button>
        </form>

        <DataTable<MembershipPlan>
          rows={plans}
          rowKey={(p) => p.id}
          loading={loading}
          columns={[
            {
              header: "Plan",
              cell: (p) => (
                <div>
                  <p className="font-semibold text-secondary">{p.name}</p>
                  <p className="text-xs text-muted-foreground">{p.description}</p>
                </div>
              ),
            },
            { header: "Price", cell: (p) => <span className="font-bold text-secondary">{inr(p.pricePaise)}</span> },
            { header: "Validity", cell: (p) => `${p.durationDays} days` },
            { header: "Status", cell: (p) => <StatusBadge status={p.isActive ? "active" : "inactive"} /> },
            {
              header: "Toggle",
              cell: (p) => (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={async () => {
                    await membershipService.togglePlanStatus(p.id, !p.isActive);
                    toast.success("Plan status updated");
                    await load();
                  }}
                >
                  {p.isActive ? "Deactivate" : "Activate"}
                </Button>
              ),
            },
          ]}
        />
      </div>
    </div>
  );
}
