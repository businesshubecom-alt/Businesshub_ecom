import { NextResponse } from "next/server";
import { fail, ok, requireAdmin } from "@/lib/api-helpers";
import { sanitizeVendorForClient } from "@/lib/vendor-auth";
import { VendorModel } from "@/models";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (admin instanceof NextResponse) return admin;
  const { id } = await params;
  const vendor = await VendorModel.findOne({ id }, { _id: 0 }).lean();
  if (!vendor) return fail("Vendor not found", 404);
  return ok(sanitizeVendorForClient(vendor as unknown as Record<string, unknown>));
}
