import { NextResponse } from "next/server";
import { ok, requireAdmin } from "@/lib/api-helpers";
import { sanitizeVendorForClient } from "@/lib/vendor-auth";
import { VendorModel } from "@/models";

export async function GET() {
  const admin = await requireAdmin();
  if (admin instanceof NextResponse) return admin;
  const vendors = await VendorModel.find({}, { _id: 0 }).sort({ createdAt: -1 }).lean();
  return ok(vendors.map((v) => sanitizeVendorForClient(v as unknown as Record<string, unknown>)));
}
