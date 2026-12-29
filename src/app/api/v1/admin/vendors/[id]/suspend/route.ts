import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { fail, ok, requireAdmin, verifySameOrigin } from "@/lib/api-helpers";
import { revokeAllUserRefreshTokens } from "@/lib/server-auth";
import { sanitizeVendorForClient } from "@/lib/vendor-auth";
import { NotificationModel, VendorModel } from "@/models";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const csrfError = verifySameOrigin(req);
  if (csrfError) return csrfError;

  const admin = await requireAdmin();
  if (admin instanceof NextResponse) return admin;

  const { id } = await params;
  const body = (await req.json()) as { suspend?: boolean; reason?: string };
  const suspend = body.suspend !== false;

  const vendor = await VendorModel.findOne({ id });
  if (!vendor) return fail("Vendor not found", 404);

  const now = new Date().toISOString();
  vendor.accountStatus = suspend ? "suspended" : "approved";
  if (!suspend) {
    vendor.approvalStatus = "approved";
    vendor.kycStatus = "approved";
  }
  vendor.updatedAt = now;
  vendor.approvalHistory = [
    ...(Array.isArray(vendor.approvalHistory) ? vendor.approvalHistory : []),
    {
      action: suspend ? "suspended" : "reactivated",
      status: String(vendor.accountStatus),
      reason: body.reason?.trim() ?? (suspend ? "Suspended by admin" : "Reactivated by admin"),
      adminId: admin.id,
      timestamp: now,
    },
  ];
  await vendor.save();

  if (suspend) {
    await revokeAllUserRefreshTokens(String(vendor.userId));
  }

  await NotificationModel.create({
    id: `notif-${crypto.randomUUID().slice(0, 8)}`,
    userId: String(vendor.userId),
    vendorId: String(vendor.id),
    type: "admin",
    title: suspend ? "Vendor Account Suspended" : "Vendor Account Reactivated",
    message: suspend
      ? `Your vendor account "${vendor.storeName}" has been suspended by Admin.`
      : `Your vendor account "${vendor.storeName}" has been reactivated. Full dashboard access is restored.`,
    isRead: false,
    createdAt: now,
  });

  return ok(sanitizeVendorForClient(vendor.toObject() as unknown as Record<string, unknown>));
}
