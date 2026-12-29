import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { fail, ok, requireSession } from "@/lib/api-helpers";
import { MembershipPlanModel, SubscriptionModel } from "@/models";

export async function POST(req: Request) {
  const session = await requireSession();
  if (session instanceof NextResponse) return session;
  const body = (await req.json()) as { planId?: string };
  const plan = await MembershipPlanModel.findOne({ id: body.planId }).lean();
  if (!plan) return fail("Membership plan not found", 404);

  const now = new Date();
  const expires = new Date(now.getTime() + plan.durationDays * 86400000);
  const sub = {
    id: `sub-${crypto.randomUUID().slice(0, 6)}`,
    userId: session.id,
    planId: plan.id,
    planName: plan.name,
    status: "pending_payment",
    startsAt: now.toISOString(),
    expiresAt: expires.toISOString(),
    autoRenew: true,
  };
  await SubscriptionModel.deleteMany({ userId: session.id });
  await SubscriptionModel.create(sub);
  return ok({ subscription: sub, requiresPaymentVerification: true }, 201);
}
