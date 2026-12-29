import { NextResponse } from "next/server";
import { ensureSeeded } from "@/lib/seed";
import { fail, ok, requireAdmin } from "@/lib/api-helpers";
import { CommissionConfigModel } from "@/models";

export async function GET() {
  await ensureSeeded();
  const cfg = await CommissionConfigModel.findOne({ key: "default" }, { _id: 0, key: 0 }).lean();
  return ok(cfg);
}

export async function PUT(req: Request) {
  const admin = await requireAdmin();
  if (admin instanceof NextResponse) return admin;
  const body = (await req.json()) as {
    level1Percent: number;
    level2Percent: number;
    level3Percent: number;
    lockDays: number;
  };
  const totalPercent = Number(body.level1Percent) + Number(body.level2Percent) + Number(body.level3Percent);
  if (totalPercent !== 20) {
    return fail("Total 3-level commission must equal 20%.", 400);
  }
  const updated = await CommissionConfigModel.findOneAndUpdate(
    { key: "default" },
    {
      $set: {
        level1Percent: Number(body.level1Percent),
        level2Percent: Number(body.level2Percent),
        level3Percent: Number(body.level3Percent),
        totalPercent,
        lockDays: Number(body.lockDays),
        updatedAt: new Date().toISOString(),
      },
    },
    { upsert: true, new: true, projection: { _id: 0, key: 0 } },
  ).lean();
  return ok(updated);
}
