import { NextResponse } from "next/server";
import { ok, requireSession } from "@/lib/api-helpers";
import { ReferralModel, WalletModel } from "@/models";

export async function GET(req: Request) {
  const session = await requireSession();
  if (session instanceof NextResponse) return session;
  const origin = new URL(req.url).origin;
  const genealogy = await ReferralModel.find({ sponsorCode: session.referralCode }, { _id: 0 }).lean();
  const allNodes = genealogy.length ? genealogy : await ReferralModel.find({}, { _id: 0 }).lean();
  const wallet = await WalletModel.findOne({ userId: session.id }, { _id: 0 }).lean();

  return ok({
    referralCode: session.referralCode,
    referralLink: `${origin}/register?ref=${session.referralCode}`,
    totalReferrals: allNodes.length,
    eligibleReferrals: allNodes.filter((r) => r.eligibleForReward).length,
    restrictedCreditBalancePaise: wallet?.referralRewardCreditPaise ?? 0,
    genealogy: allNodes,
  });
}
