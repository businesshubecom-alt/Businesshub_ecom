import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { fail, ok, requireAdmin } from "@/lib/api-helpers";
import { WalletModel, WalletTransactionModel } from "@/models";
import type { WalletBucketKey } from "@/types";

const FIELD_MAP: Record<WalletBucketKey, string> = {
  customerFunded: "customerFundedPaise",
  referralReward: "referralRewardCreditPaise",
  lockedCommission: "lockedCommissionPaise",
  withdrawableCommission: "withdrawableCommissionPaise",
  vendorEarnings: "vendorEarningsPaise",
  pendingSettlements: "pendingSettlementsPaise",
};

export async function POST(req: Request) {
  const admin = await requireAdmin();
  if (admin instanceof NextResponse) return admin;
  const body = (await req.json()) as {
    userId: string;
    bucket: WalletBucketKey;
    deltaPaise: number;
    reason: string;
  };
  const wallet = await WalletModel.findOne({ userId: body.userId });
  if (!wallet) return fail("Wallet not found", 404);
  const field = FIELD_MAP[body.bucket];
  if (!field) return fail("Invalid wallet bucket", 400);

  const currentVal = Number((wallet as unknown as Record<string, number>)[field] ?? 0);
  const nextVal = Math.max(0, currentVal + Number(body.deltaPaise));
  (wallet as unknown as Record<string, unknown>)[field] = nextVal;
  wallet.updatedAt = new Date().toISOString();
  await wallet.save();

  await WalletTransactionModel.create({
    id: `wtx-${crypto.randomUUID().slice(0, 8)}`,
    userId: body.userId,
    bucket: body.bucket,
    type: "adjustment",
    amountPaise: Math.abs(Number(body.deltaPaise)),
    description: `Admin adjustment (${body.deltaPaise >= 0 ? "+" : "-"}): ${body.reason}`,
    referenceId: `ADJ-${Date.now().toString().slice(-6)}`,
    status: "completed",
    createdAt: new Date().toISOString(),
  });

  const { _id, ...rest } = wallet.toObject();
  return ok(rest);
}
