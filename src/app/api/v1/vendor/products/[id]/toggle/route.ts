import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { fail, ok, requireApprovedVendor, verifySameOrigin } from "@/lib/api-helpers";
import { ProductApprovalHistoryModel, ProductModel } from "@/models";
import type { VendorOffer } from "@/types";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const csrfError = verifySameOrigin(req);
  if (csrfError) return csrfError;

  const ctx = await requireApprovedVendor();
  if (ctx instanceof NextResponse) return ctx;

  const { id } = await params;
  const product = await ProductModel.findOne({ id });
  if (!product) return fail("Product not found", 404);

  const offers = (product.offers ?? []) as VendorOffer[];
  const owns = product.vendorId === ctx.vendorId || offers.some((o) => o.vendorId === ctx.vendorId);
  if (!owns) return fail("You are not authorized to update this product.", 403);

  const body = (await req.json().catch(() => ({}))) as { isEnabled?: boolean };
  const nextEnabled = typeof body.isEnabled === "boolean" ? body.isEnabled : !product.isEnabled;
  const prevStatus = String(product.status ?? product.approvalStatus ?? "pending");

  product.isEnabled = nextEnabled;
  if (!nextEnabled) {
    product.status = "inactive";
  } else if (product.approvalStatus === "approved") {
    product.status = "approved";
  }
  product.offers = offers.map((o) =>
    o.vendorId === ctx.vendorId ? { ...o, isActive: nextEnabled } : o,
  );
  product.updatedAt = new Date().toISOString();
  await product.save();

  await ProductApprovalHistoryModel.create({
    id: `pah-${crypto.randomUUID().slice(0, 8)}`,
    productId: id,
    action: nextEnabled ? "reactivated" : "deactivated",
    previousStatus: prevStatus,
    nextStatus: String(product.status),
    reason: null,
    actorUserId: ctx.user.id,
    actorRole: "vendor",
    createdAt: new Date().toISOString(),
  });

  const { _id, ...rest } = product.toObject();
  void _id;
  return ok(rest);
}
