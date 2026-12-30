import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { fail, ok, requireAdmin, verifySameOrigin } from "@/lib/api-helpers";
import { NotificationModel, ProductApprovalHistoryModel, ProductModel, VendorModel } from "@/models";
import type { VendorOffer } from "@/types";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const csrfError = verifySameOrigin(req);
  if (csrfError) return csrfError;

  const admin = await requireAdmin();
  if (admin instanceof NextResponse) return admin;

  const { id } = await params;
  const body = (await req.json().catch(() => ({}))) as { reason?: string };
  const reason = String(body.reason ?? "").trim();
  if (reason.length < 3) {
    return fail("A rejection reason (minimum 3 characters) is required.", 400);
  }

  const product = await ProductModel.findOne({ id });
  if (!product) return fail("Product not found", 404);

  const prevStatus = String(product.status ?? product.approvalStatus ?? "pending");
  product.status = "rejected";
  product.approvalStatus = "rejected";
  product.rejectionReason = reason;
  product.updatedAt = new Date().toISOString();
  product.offers = ((product.offers ?? []) as VendorOffer[]).map((o) => ({
    ...o,
    status: "rejected",
    isActive: false,
  }));
  await product.save();

  await ProductApprovalHistoryModel.create({
    id: `pah-${crypto.randomUUID().slice(0, 8)}`,
    productId: id,
    action: "rejected",
    previousStatus: prevStatus,
    nextStatus: "rejected",
    reason,
    actorUserId: admin.id,
    actorRole: admin.role,
    createdAt: new Date().toISOString(),
  });

  const vendorId = String(product.vendorId ?? (product.offers as VendorOffer[])[0]?.vendorId ?? "");
  if (vendorId) {
    const vendor = await VendorModel.findOne({ id: vendorId }, { userId: 1 }).lean();
    if (vendor?.userId) {
      await NotificationModel.create({
        id: `notif-${crypto.randomUUID().slice(0, 8)}`,
        userId: String(vendor.userId),
        vendorId,
        type: "product",
        title: "Product Rejected",
        message: `Your product "${product.name}" was rejected. Reason: ${reason}`,
        isRead: false,
        createdAt: new Date().toISOString(),
      });
    }
  }

  const { _id, ...rest } = product.toObject();
  void _id;
  return ok(rest);
}
