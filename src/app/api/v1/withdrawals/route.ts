import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { fail, ok, requireSession } from "@/lib/api-helpers";
import { WalletModel, WithdrawalModel } from "@/models";

export async function POST(req: Request) {
  const session = await requireSession();
  if (session instanceof NextResponse) return session;
  const body = (await req.json()) as {
    sourceBucket: "withdrawableCommission" | "vendorEarnings";
    amountPaise: number;
    bankDetails: Record<string, unknown>;
  };
  const wallet = await WalletModel.findOne({ userId: session.id }).lean();
  if (!wallet) return fail("Wallet not found", 404);
  const available =
    body.sourceBucket === "withdrawableCommission"
      ? wallet.withdrawableCommissionPaise
      : wallet.vendorEarningsPaise;
  if (Number(body.amountPaise) > available) {
    return fail("Requested amount exceeds available balance in selected bucket.", 400);
  }
  const created = await WithdrawalModel.create({
    id: `wd-${crypto.randomUUID().slice(0, 6)}`,
    userId: session.id,
    userName: session.fullName,
    sourceBucket: body.sourceBucket,
    amountPaise: Number(body.amountPaise),
    bankDetails: body.bankDetails,
    status: "pending",
    requestedAt: new Date().toISOString(),
  });
  const { _id, ...rest } = created.toObject();
  return ok(rest, 201);
}
