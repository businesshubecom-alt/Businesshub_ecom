"use client";

import { useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { errMsg, inr } from "@/lib/format";
import {
  activateLocalMembership,
  addLocalPlan,
  getLocalPlans,
  getLocalSellers,
} from "@/lib/local-store";
import { PageTitle, StatusBadge } from "@/components/site/bits";
import { Panel, SimpleTable } from "@/components/site/Dashboard";
import { Field } from "@/components/site/Field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export default function AdminMembershipPage() {
  const qc = useQueryClient();
  const [saving, setSaving] = useState(false);

  const { data: plans } = useQuery({
    queryKey: ["admin-plans"],
    queryFn: async () => getLocalPlans(),
  });
  const { data: sellers } = useQuery({
    queryKey: ["admin-approved-sellers"],
    queryFn: async () => getLocalSellers(),
  });

  const savePlan = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    setSaving(true);
    addLocalPlan({
      name: String(form.get("name")),
      description: String(form.get("description")),
      price_paise: Math.round(Number(form.get("price")) * 100),
      duration_days: Number(form.get("duration")),
      product_limit: form.get("product_limit") ? Number(form.get("product_limit")) : null,
      features: String(form.get("features"))
        .split("\n")
        .map((value) => value.trim())
        .filter(Boolean),
    });
    setSaving(false);
    formElement.reset();
    toast.success("Membership plan created");
    await qc.invalidateQueries({ queryKey: ["admin-plans"] });
    await qc.invalidateQueries({ queryKey: ["plans"] });
  };

  const activate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const userId = String(form.get("user"));
    const planId = String(form.get("plan"));
    const note = String(form.get("note"));
    if (!userId || !planId || note.trim().length < 3) {
      toast.error("Select a seller and provide the manual payment note");
      return;
    }
    setSaving(true);
    try {
      activateLocalMembership(userId, planId, note);
      toast.success("Membership activated with an admin payment record");
      await qc.invalidateQueries();
    } catch (error) {
      toast.error(errMsg(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageTitle title="Membership management" text="Plans and verified or manually recorded activation." />
      <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
        <Panel title="Create plan">
          <form onSubmit={(event) => void savePlan(event)} className="space-y-3">
            <Field name="name" label="Plan name"><Input name="name" required /></Field>
            <Field name="price" label="Price (₹)"><Input name="price" type="number" min="0" step="0.01" required /></Field>
            <Field name="duration" label="Duration (days)"><Input name="duration" type="number" min="1" required /></Field>
            <Field name="product_limit" label="Product limit (blank = unlimited)"><Input name="product_limit" type="number" min="1" /></Field>
            <Field name="features" label="Features (one per line)"><Textarea name="features" /></Field>
            <Field name="description" label="Description"><Textarea name="description" required /></Field>
            <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Create plan"}</Button>
          </form>
        </Panel>
        <div className="space-y-6">
          <Panel title="Plan catalogue">
            <SimpleTable
              rows={plans}
              rowKey={(row) => row.id}
              empty={<p className="text-sm text-muted-foreground">No plans.</p>}
              columns={[
                { head: "Plan", cell: (row) => <div><p className="font-medium">{row.name}</p><p className="text-xs text-muted-foreground">{row.description}</p></div> },
                { head: "Price", cell: (row) => inr(row.price_paise) },
                { head: "Duration", cell: (row) => `${row.duration_days} days` },
                { head: "Limit", cell: (row) => row.product_limit ?? "Unlimited" },
                { head: "Status", cell: (row) => <StatusBadge status={row.is_active ? "active" : "inactive"} /> },
              ]}
            />
          </Panel>
          <Panel title="Manually activate membership">
            <p className="mb-4 text-xs text-muted-foreground">Use only when payment is verified outside the system. A manual payment record is created with an audit note.</p>
            <form onSubmit={(event) => void activate(event)} className="grid gap-3 sm:grid-cols-3">
              <Field name="user" label="Seller">
                <Select name="user">
                  <SelectTrigger><SelectValue placeholder="Select seller" /></SelectTrigger>
                  <SelectContent>{sellers?.map((seller) => <SelectItem key={seller.user_id} value={seller.user_id}>{seller.store_name}</SelectItem>)}</SelectContent>
                </Select>
              </Field>
              <Field name="plan" label="Plan">
                <Select name="plan">
                  <SelectTrigger><SelectValue placeholder="Select plan" /></SelectTrigger>
                  <SelectContent>{plans?.filter((plan) => plan.is_active).map((plan) => <SelectItem key={plan.id} value={plan.id}>{plan.name}</SelectItem>)}</SelectContent>
                </Select>
              </Field>
              <Field name="note" label="Verified payment note"><Input name="note" required /></Field>
              <div className="sm:col-span-3"><Button type="submit" disabled={saving}>Activate manually</Button></div>
            </form>
          </Panel>
        </div>
      </div>
    </>
  );
}
