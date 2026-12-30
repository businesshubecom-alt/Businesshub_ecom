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
  const vendor = await VendorModel.findOne({ id });
  if (!vendor) return fail("Vendor not found", 404);

  const now = new Date().toISOString();
  vendor.approvalStatus = "approved";
  vendor.kycStatus = "approved";
  vendor.accountStatus = "approved";
  vendor.rejectionReason = null;
  vendor.approvedAt = now;
  vendor.approvedByAdminId = admin.id;
  vendor.updatedAt = now;
  vendor.kycDocuments = vendor.kycDocuments.map((d: Record<string, unknown>) => ({
    ...d,
    verified: true,
  }));
  vendor.approvalHistory = [
    ...(Array.isArray(vendor.approvalHistory) ? vendor.approvalHistory : []),
    {
      action: "approved",
      status: "approved",
      reason: "Approved by admin",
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
    title: "Vendor Account Approved",
    message: `Congratulations! "${vendor.storeName}" is now approved. Full Vendor Central access is unlocked.`,
    isRead: false,
    createdAt: now,
  });

  return ok(sanitizeVendorForClient(vendor.toObject() as unknown as Record<string, unknown>));
}
