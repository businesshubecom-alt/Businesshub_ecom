"use client";

import { useMemberships, usePlans, currentMembership } from "@/lib/account";
import { fmtDate, inr } from "@/lib/format";
import { PageTitle, StatusBadge } from "@/components/site/bits";
import { Panel } from "@/components/site/Dashboard";

export default function SellerMembershipPage() {
  const { data: plans } = usePlans();
  const { data: memberships } = useMemberships();
  const current = currentMembership(memberships);
  return (
    <>
      <PageTitle title="Membership" text="Membership activation and renewal status." />
      <Panel title="Current membership">
        {!current ? (
          <p className="text-sm text-muted-foreground">No active membership. Choose a plan below; activation is completed only after verified payment or an admin-approved manual activation.</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            <div><p className="text-xs text-muted-foreground">Plan</p><p className="mt-1 font-semibold">{current.plan_name}</p></div>
            <div><p className="text-xs text-muted-foreground">Status</p><div className="mt-1"><StatusBadge status="active" /></div></div>
            <div><p className="text-xs text-muted-foreground">Starts</p><p className="mt-1">{fmtDate(current.starts_at)}</p></div>
            <div><p className="text-xs text-muted-foreground">Expires</p><p className="mt-1 font-semibold">{fmtDate(current.expires_at)}</p></div>
            <div><p className="text-xs text-muted-foreground">Product limit</p><p className="mt-1">{current.product_limit ?? "Unlimited"}</p></div>
          </div>
        )}
      </Panel>
      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {plans?.map((plan) => (
          <section key={plan.id} className="rounded-xl border bg-card p-5 shadow-card">
            <h2 className="font-semibold">{plan.name}</h2>
            <p className="mt-2 text-2xl font-bold">{inr(plan.price_paise)}</p>
            <p className="mt-1 text-sm text-muted-foreground">{plan.duration_days} days</p>
            <p className="mt-3 text-sm">{plan.product_limit ? `Up to ${plan.product_limit} products` : "Unlimited products"}</p>
            <p className="mt-3 text-sm text-muted-foreground">{plan.description}</p>
            {plan.features.map((feature) => <p key={feature} className="mt-1 text-xs text-muted-foreground">• {feature}</p>)}
          </section>
        ))}
      </div>
    </>
  );
}
