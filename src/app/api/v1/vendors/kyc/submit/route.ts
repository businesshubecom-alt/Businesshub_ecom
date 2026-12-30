import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { fail, ok, requireActiveVendor, verifySameOrigin } from "@/lib/api-helpers";
import { maskAccountNumber, normalizeVendorKycStatus, sanitizeVendorForClient } from "@/lib/vendor-auth";
import { NotificationModel, VendorModel } from "@/models";
import { vendorKycSchema } from "@/validations/schemas";
import type { VendorKycDocument } from "@/types";

export async function POST(req: Request) {
  const csrfError = verifySameOrigin(req);
  if (csrfError) return csrfError;

  const ctx = await requireActiveVendor();
  if (ctx instanceof NextResponse) return ctx;

  const currentKycStatus = normalizeVendorKycStatus(ctx.vendor);
  if (currentKycStatus === "under_review") {
    return fail("Your KYC application is already under review and cannot be edited right now.", 409);
  }
  if (currentKycStatus === "approved") {
    return fail("Your KYC is already approved.", 409);
  }

  const body = (await req.json()) as Record<string, unknown>;
  const parsed = vendorKycSchema.safeParse(body);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Invalid KYC submission details", 400);
  }

  const gstRequired = (process.env.VENDOR_GST_REQUIRED ?? "false").toLowerCase() === "true";
  if (gstRequired && !parsed.data.gstNumber) {
    return fail("GST number is required according to marketplace policy.", 400);
  }

  const rawDocs = Array.isArray(body["kycDocuments"])
    ? (body["kycDocuments"] as Array<Record<string, unknown>>)
    : [];
  const now = new Date().toISOString();
  const normalizedDocs: VendorKycDocument[] = rawDocs
    .filter((d) => typeof d["url"] === "string" && String(d["url"]).length > 0)
    .slice(0, 10)
    .map((d) => ({
      id: typeof d["id"] === "string" ? d["id"] : `kyc-${crypto.randomUUID().slice(0, 8)}`,
      name: String(d["name"] ?? "KYC Document"),
      docType: String(d["docType"] ?? "supporting"),
      url: String(d["url"]),
      publicId: String(d["publicId"] ?? ""),
      mimeType: String(d["mimeType"] ?? ""),
      sizeBytes: Number(d["sizeBytes"] ?? 0),
      verified: false,
      uploadedAt: typeof d["uploadedAt"] === "string" ? d["uploadedAt"] : now,
    }));

  const updated = await VendorModel.findOneAndUpdate(
    { id: ctx.vendorId, userId: ctx.user.id },
    {
      $set: {
        storeName: parsed.data.storeName,
        businessType: parsed.data.businessType,
        panNumber: parsed.data.panNumber.toUpperCase(),
        gstNumber: parsed.data.gstNumber ? parsed.data.gstNumber.toUpperCase() : null,
        address: parsed.data.address,
        city: parsed.data.city,
        storeDescription: parsed.data.storeDescription,
        bankDetails: {
          accountHolderName: parsed.data.accountHolderName,
          accountNumberMasked: maskAccountNumber(parsed.data.accountNumber),
          ifscCode: parsed.data.ifscCode.toUpperCase(),
          bankName: parsed.data.bankName,
          upiId: parsed.data.upiId || "",
        },
        ...(normalizedDocs.length > 0 ? { kycDocuments: normalizedDocs } : {}),
        approvalStatus: "under_review",
        kycStatus: "under_review",
        accountStatus: "under_review",
        rejectionReason: null,
        updatedAt: now,
      },
      $push: {
        approvalHistory: {
          action: "kyc_submitted",
          status: "under_review",
          reason: "Vendor submitted KYC details for admin review.",
          adminId: null,
          timestamp: now,
        },
      },
    },
    { new: true, projection: { _id: 0 } },
  ).lean();

  if (!updated) return fail("Vendor profile not found", 404);

  await NotificationModel.create({
    id: `notif-${crypto.randomUUID().slice(0, 8)}`,
    userId: ctx.user.id,
    vendorId: ctx.vendorId,
    type: "kyc",
    title: "KYC submitted for review",
    message: `Your KYC application for "${parsed.data.storeName}" is now under admin review.`,
    isRead: false,
    createdAt: now,
  });

  return ok(sanitizeVendorForClient(updated as unknown as Record<string, unknown>));
}
