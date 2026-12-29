import { NextResponse } from "next/server";
import { fail, ok, requireAdmin } from "@/lib/api-helpers";
import { ContestModel } from "@/models";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (admin instanceof NextResponse) return admin;
  const { id } = await params;
  const body = (await req.json()) as {
    winnerName: string;
    prizeDistributionStatus: "pending" | "distributed";
  };
  const updated = await ContestModel.findOneAndUpdate(
    { id },
    {
      $set: {
        status: "completed",
        winnerUserId: "user-cust-1",
        winnerName: body.winnerName,
        prizeDistributionStatus: body.prizeDistributionStatus,
      },
    },
    { new: true, projection: { _id: 0 } },
  ).lean();
  if (!updated) return fail("Contest not found", 404);
  return ok(updated);
}
