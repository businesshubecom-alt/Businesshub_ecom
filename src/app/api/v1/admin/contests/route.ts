import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { ok, requireAdmin } from "@/lib/api-helpers";
import { ContestModel } from "@/models";

export async function GET() {
  const admin = await requireAdmin();
  if (admin instanceof NextResponse) return admin;
  const list = await ContestModel.find({}, { _id: 0 }).lean();
  return ok(list);
}

export async function POST(req: Request) {
  const admin = await requireAdmin();
  if (admin instanceof NextResponse) return admin;
  const body = (await req.json()) as Record<string, unknown>;
  const created = await ContestModel.create({
    id: `contest-${crypto.randomUUID().slice(0, 6)}`,
    title: String(body["title"] ?? ""),
    contestType: String(body["contestType"] ?? "daily_order_draw"),
    prizeDescription: String(body["prizeDescription"] ?? ""),
    prizeAmountPaise: Number(body["prizeAmountPaise"] ?? 0),
    eligibilityRule: String(body["eligibilityRule"] ?? ""),
    contestDate: String(body["contestDate"] ?? ""),
    status: "active",
    participantsCount: 0,
    prizeDistributionStatus: "pending",
  });
  const { _id, ...rest } = created.toObject();
  return ok(rest, 201);
}
