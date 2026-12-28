import { NextResponse } from "next/server";
import { fail, ok, requireSession } from "@/lib/api-helpers";
import { VendorModel } from "@/models";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireSession();
  if (session instanceof NextResponse) return session;
  const { id } = await params;
  const body = (await req.json()) as Record<string, unknown>;
  const updated = await VendorModel.findOneAndUpdate(
    { id, userId: session.id },
    { $set: body },
    { new: true, projection: { _id: 0 } },
  ).lean();
  if (!updated) return fail("Vendor not found", 404);
  return ok(updated);
}
