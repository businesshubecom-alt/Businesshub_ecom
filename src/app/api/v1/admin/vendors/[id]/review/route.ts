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
  const body = (await req.json()) as {
    approvalStatus?: string;
    accountStatus?: string;
    rejectionReason?: string;
  };

  const vendor = await VendorModel.findOne({ id });
  if (!vendor) return fail("Vendor not found", 404);

  const now = new Date().toISOString();
  const actionStatus = body.accountStatus === "suspended" ? "suspended" : body.approvalStatus;

  if (actionStatus === "rejected" && !body.rejectionReason?.trim()) {
    return fail("A rejection reason is required when rejecting a vendor.", 400);
  }

  if (actionStatus === "approved") {
    vendor.approvalStatus = "approved";
    vendor.kycStatus = "approved";
    vendor.accountStatus = "approved";
    vendor.rejectionReason = null;
    vendor.approvedAt = now;
    vendor.approvedByAdminId = admin.id;
    vendor.kycDocuments = vendor.kycDocuments.map((d: Record<string, unknown>) => ({
      ...d,
      verified: true,
    }));
  } else if (actionStatus === "rejected") {
    vendor.approvalStatus = "rejected";
    vendor.kycStatus = "rejected";
    vendor.accountStatus = "rejected";
    vendor.rejectionReason = body.rejectionReason?.trim() ?? null;
    vendor.rejectedAt = now;
    vendor.rejectedByAdminId = admin.id;
  } else if (actionStatus === "suspended") {
    vendor.accountStatus = "suspended";
    vendor.rejectionReason = body.rejectionReason?.trim() ?? vendor.rejectionReason ?? null;
    await revokeAllUserRefreshTokens(String(vendor.userId));
  } else if (body.approvalStatus) {
    vendor.approvalStatus = body.approvalStatus as typeof vendor.approvalStatus;
    vendor.kycStatus = (body.approvalStatus === "under_review" ? "under_review" : vendor.kycStatus) as typeof vendor.kycStatus;
  }

  vendor.updatedAt = now;
  vendor.approvalHistory = [
    ...(Array.isArray(vendor.approvalHistory) ? vendor.approvalHistory : []),
    {
      action: actionStatus === "suspended" ? "suspended" : `review_${actionStatus ?? "updated"}`,
      status: String(vendor.accountStatus),
      reason: body.rejectionReason?.trim() ?? null,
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
    title:
      actionStatus === "approved"
        ? "Vendor Account Approved"
        : actionStatus === "rejected"
          ? "Vendor KYC Rejected"
          : actionStatus === "suspended"
            ? "Vendor Account Suspended"
            : "Vendor Status Updated",
    message:
      actionStatus === "approved"
        ? `Congratulations! "${vendor.storeName}" is now approved. Full Vendor Central access is unlocked.`
        : actionStatus === "rejected"
          ? `Your KYC application for "${vendor.storeName}" was rejected: ${vendor.rejectionReason}`
          : actionStatus === "suspended"
            ? `Your vendor store "${vendor.storeName}" has been suspended by Admin.`
            : `Your vendor application status is now "${vendor.approvalStatus}".`,
    isRead: false,
    createdAt: now,
  });

  return ok(sanitizeVendorForClient(vendor.toObject() as unknown as Record<string, unknown>));
}
