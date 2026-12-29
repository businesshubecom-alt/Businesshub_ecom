import { NextResponse } from "next/server";
import { fail, ok, requireAdmin } from "@/lib/api-helpers";
import { WithdrawalModel } from "@/models";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (admin instanceof NextResponse) return admin;
  const { id } = await params;
  const body = (await req.json()) as {
    status: "approved" | "rejected" | "paid";
    transactionRef?: string;
    adminNote?: string;
  };
  const updated = await WithdrawalModel.findOneAndUpdate(
    { id },
    {
      $set: {
        status: body.status,
        ...(body.transactionRef !== undefined ? { transactionRef: body.transactionRef } : {}),
        ...(body.adminNote !== undefined ? { adminNote: body.adminNote } : {}),
        processedAt: new Date().toISOString(),
      },
    },
    { new: true, projection: { _id: 0 } },
  ).lean();
  if (!updated) return fail("Withdrawal request not found", 404);
  return ok(updated);
}
