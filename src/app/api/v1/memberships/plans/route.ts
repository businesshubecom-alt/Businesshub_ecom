import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { ensureSeeded } from "@/lib/seed";
import { ok, requireAdmin } from "@/lib/api-helpers";
import { MembershipPlanModel } from "@/models";

export async function GET() {
  await ensureSeeded();
  const plans = await MembershipPlanModel.find({}, { _id: 0 }).lean();
  return ok(plans);
}

export async function POST(req: Request) {
  const admin = await requireAdmin();
  if (admin instanceof NextResponse) return admin;
  const body = (await req.json()) as Record<string, unknown>;
  const created = await MembershipPlanModel.create({
    id: `plan-${crypto.randomUUID().slice(0, 6)}`,
    name: String(body["name"] ?? ""),
    description: String(body["description"] ?? ""),
    pricePaise: Number(body["pricePaise"] ?? 0),
    durationDays: Number(body["durationDays"] ?? 30),
    benefits: Array.isArray(body["benefits"]) ? body["benefits"] : [],
    isActive: body["isActive"] !== false,
  });
  const { _id, ...rest } = created.toObject();
  return ok(rest, 201);
}
