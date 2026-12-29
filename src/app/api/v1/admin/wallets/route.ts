import { NextResponse } from "next/server";
import { ok, requireAdmin } from "@/lib/api-helpers";
import { WalletModel } from "@/models";

export async function GET() {
  const admin = await requireAdmin();
  if (admin instanceof NextResponse) return admin;
  const wallets = await WalletModel.find({}, { _id: 0 }).lean();
  return ok(wallets);
}
