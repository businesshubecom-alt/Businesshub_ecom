"use client";

import { useEffect, useState } from "react";
import { Check, Crown } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks";
import { launchPaymentCheckout } from "@/lib/payment-gateway";
import { membershipService } from "@/services/membership.service";
import { paymentService } from "@/services/payment.service";
import type { MembershipPlan, MembershipSubscription } from "@/types";
import { errMsg, fmtDate, inr } from "@/utils/format";
import { StatusBadge } from "@/components/common/StatusBadge";
import { LoadingSkeleton, PageHeader } from "@/components/common/States";
import { Button } from "@/components/ui/button";

export default function MembershipPage() {
  const { user } = useAuth();
  const [plans, setPlans] = useState<MembershipPlan[]>([]);
  const [subscription, setSubscription] = useState<MembershipSubscription | null>(null);
  const [loading, setLoading] = useState(true);
  const [buyingId, setBuyingId] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    const [p, s] = await Promise.all([membershipService.listPlans(), membershipService.getMySubscription()]);
    setPlans(p.filter((item) => item.isActive));
    setSubscription(s);
    setLoading(false);
  };

  useEffect(() => {
    void load();
  }, []);

  const handlePurchase = async (plan: MembershipPlan) => {
    setBuyingId(plan.id);
    try {
      const res = await membershipService.initiatePurchase(plan.id);
      const session = await paymentService.createCheckoutSession({
        orderId: res.subscription.id,
        gateway: "razorpay",
        amountPaise: plan.pricePaise,
      });
      const gw = await launchPaymentCheckout(session, {
        name: user?.fullName ?? "Member",
        email: user?.email ?? "customer@bznesshub.com",
        phone: user?.phone ?? "9999999999",
      });
      toast.info(gw.message);
      await load();
    } catch (error) {
      toast.error(errMsg(error));
    } finally {
      setBuyingId(null);
    }
  };

  return (
    <div>
      <PageHeader
        title="Membership Plans"
        description="Unlock 3-level referral commissions (10% / 5% / 5%) and Daily Prize Contests"
      />

      {loading ? (
        <LoadingSkeleton rows={4} />
      ) : (
        <div className="space-y-6">
          <section className="rounded-xl border bg-card p-5 shadow-card">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Crown className="size-5" />
                </span>
                <div>
                  <p className="text-xs text-muted-foreground">Current Membership</p>
                  <p className="font-bold text-secondary">
                    {subscription ? subscription.planName : "No active membership"}
                  </p>
                </div>
              </div>
              {subscription ? (
                <div className="flex items-center gap-3 text-sm">
                  <span className="text-muted-foreground">Valid until {fmtDate(subscription.expiresAt)}</span>
                  <StatusBadge status={subscription.status} />
                </div>
              ) : null}
            </div>
          </section>

          <div className="grid gap-4 md:grid-cols-3">
            {plans.map((plan) => {
              const isCurrent = subscription?.planId === plan.id && subscription.status === "active";
              return (
                <section
                  key={plan.id}
                  className={`flex flex-col justify-between rounded-xl border bg-card p-5 shadow-card ${
                    plan.isPopular ? "border-primary ring-1 ring-primary/30" : ""
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-lg font-bold text-secondary">{plan.name}</h2>
                      {plan.isPopular ? <StatusBadge status="approved" text="Popular" /> : null}
                    </div>
                    <p className="mt-2 text-3xl font-extrabold text-secondary">{inr(plan.pricePaise)}</p>
                    <p className="text-xs text-muted-foreground">{plan.durationDays} days validity</p>
                    <p className="mt-3 text-sm text-muted-foreground">{plan.description}</p>
                    <ul className="mt-4 space-y-2 text-xs text-secondary">
                      {plan.benefits.map((b) => (
                        <li key={b} className="flex items-start gap-2">
                          <Check className="mt-0.5 size-3.5 shrink-0 text-primary" />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <Button
                    className="mt-6 w-full"
                    variant={isCurrent ? "outline" : "default"}
                    disabled={isCurrent || buyingId === plan.id}
                    onClick={() => void handlePurchase(plan)}
                  >
                    {isCurrent ? "Active Plan" : buyingId === plan.id ? "Preparing Checkout..." : "Purchase / Upgrade"}
                  </Button>
                </section>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
