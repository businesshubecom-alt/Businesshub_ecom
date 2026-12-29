import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { fail, ok, requireAdmin, verifySameOrigin } from "@/lib/api-helpers";
import { sanitizeVendorForClient } from "@/lib/vendor-auth";
import { NotificationModel, VendorModel } from "@/models";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const csrfError = verifySameOrigin(req);
  if (csrfError) return csrfError;

  const admin = await requireAdmin();
  if (admin instanceof NextResponse) return admin;

  const { id } = await params;
  const body = (await req.json()) as { reason?: string; rejectionReason?: string };
  const reason = (body.reason ?? body.rejectionReason ?? "").trim();
  if (!reason) return fail("A mandatory rejection reason is required.", 400);

  const vendor = await VendorModel.findOne({ id });
  if (!vendor) return fail("Vendor not found", 404);

  const now = new Date().toISOString();
  vendor.approvalStatus = "rejected";
  vendor.kycStatus = "rejected";
  vendor.accountStatus = "rejected";
  vendor.rejectionReason = reason;
  vendor.rejectedAt = now;
  vendor.rejectedByAdminId = admin.id;
  vendor.updatedAt = now;
  vendor.approvalHistory = [
    ...(Array.isArray(vendor.approvalHistory) ? vendor.approvalHistory : []),
    {
      action: "rejected",
      status: "rejected",
      reason,
      adminId: admin.id,
      timestamp: now,
    },
  ];
  await vendor.save();

  await NotificationModel.create({
    id: `notif-${crypto.randomUUID().slice(0, 8)}`,
    userId: String(vendor.userId),
    vendorId: String(vendor.id),
    type: "kyc",
    title: "Vendor KYC Rejected",
    message: `Your KYC application for "${vendor.storeName}" was rejected: ${reason}`,
    isRead: false,
    createdAt: now,
  });

  return ok(sanitizeVendorForClient(vendor.toObject() as unknown as Record<string, unknown>));
}
