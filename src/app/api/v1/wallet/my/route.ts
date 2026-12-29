import { NextResponse } from "next/server";
import { ok, requireSession } from "@/lib/api-helpers";
import { WalletModel, WalletTransactionModel } from "@/models";

export async function GET() {
  const session = await requireSession();
  if (session instanceof NextResponse) return session;
  let balances = await WalletModel.findOne({ userId: session.id }, { _id: 0 }).lean();
  if (!balances) {
    balances = (
      await WalletModel.create({
        userId: session.id,
        customerFundedPaise: 0,
        referralRewardCreditPaise: 0,
        lockedCommissionPaise: 0,
        withdrawableCommissionPaise: 0,
        vendorEarningsPaise: 0,
        pendingSettlementsPaise: 0,
        updatedAt: new Date().toISOString(),
      })
    ).toObject();
  }
  const transactions = await WalletTransactionModel.find({ userId: session.id }, { _id: 0 })
    .sort({ createdAt: -1 })
    .lean();
  return ok({ balances, transactions });
}
