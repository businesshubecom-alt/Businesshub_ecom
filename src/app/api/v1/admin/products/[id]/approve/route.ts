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
  const product = await ProductModel.findOne({ id });
  if (!product) return fail("Product not found", 404);

  const prevStatus = String(product.status ?? product.approvalStatus ?? "pending");
  product.status = "approved";
  product.approvalStatus = "approved";
  product.isEnabled = true;
  product.rejectionReason = null;
  product.updatedAt = new Date().toISOString();
  product.offers = ((product.offers ?? []) as VendorOffer[]).map((o) => ({
    ...o,
    status: "approved",
    isActive: true,
  }));
  await product.save();

  await ProductApprovalHistoryModel.create({
    id: `pah-${crypto.randomUUID().slice(0, 8)}`,
    productId: id,
    action: "approved",
    previousStatus: prevStatus,
    nextStatus: "approved",
    reason: null,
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
        title: "Product Approved",
        message: `Your product "${product.name}" has been approved and is now live.`,
        isRead: false,
        createdAt: new Date().toISOString(),
      });
    }
  }

  const { _id, ...rest } = product.toObject();
  void _id;
  return ok(rest);
}
