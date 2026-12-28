import { NextResponse } from "next/server";
import { fail, ok, requireAdmin } from "@/lib/api-helpers";
import { VendorModel } from "@/models";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (admin instanceof NextResponse) return admin;
  const { id } = await params;
  const body = (await req.json()) as { approvalStatus: string; rejectionReason?: string };
  const vendor = await VendorModel.findOne({ id });
  if (!vendor) return fail("Vendor not found", 404);
  vendor.approvalStatus = body.approvalStatus as typeof vendor.approvalStatus;
  vendor.rejectionReason = body.rejectionReason ?? null;
  if (body.approvalStatus === "approved") {
    vendor.kycDocuments = vendor.kycDocuments.map((d: { id?: string; name?: string; url?: string; verified?: boolean }) => ({
      ...d,
      verified: true,
    }));
  }
  await vendor.save();
  const { _id, ...rest } = vendor.toObject();
  return ok(rest);
}
