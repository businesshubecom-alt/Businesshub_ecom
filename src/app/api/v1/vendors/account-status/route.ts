import { NextResponse } from "next/server";
import { ok, requireVendor } from "@/lib/api-helpers";
import { normalizeVendorAccountStatus, normalizeVendorKycStatus } from "@/lib/vendor-auth";

export async function GET() {
  const ctx = await requireVendor();
  if (ctx instanceof NextResponse) return ctx;

  return ok({
    vendorId: ctx.vendorId,
    storeName: String(ctx.vendor["storeName"] ?? ""),
    accountStatus: normalizeVendorAccountStatus(ctx.vendor),
    kycStatus: normalizeVendorKycStatus(ctx.vendor),
    approvalStatus: String(ctx.vendor["approvalStatus"] ?? "pending_kyc"),
    rejectionReason: (ctx.vendor["rejectionReason"] as string | null) ?? null,
    approvedAt: (ctx.vendor["approvedAt"] as string | null) ?? null,
    rejectedAt: (ctx.vendor["rejectedAt"] as string | null) ?? null,
  });
}
