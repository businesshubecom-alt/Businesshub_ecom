import { NextResponse } from "next/server";
import { fail, ok, requireActiveVendor, verifySameOrigin } from "@/lib/api-helpers";
import { maskAccountNumber, sanitizeVendorForClient } from "@/lib/vendor-auth";
import { VendorModel } from "@/models";
import { bankDetailsSchema } from "@/validations/schemas";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const csrfError = verifySameOrigin(req);
  if (csrfError) return csrfError;

  const ctx = await requireActiveVendor();
  if (ctx instanceof NextResponse) return ctx;

  const { id } = await params;
  if (ctx.vendorId !== id) {
    return fail("You are not authorized to update another vendor's bank details.", 403);
  }

  const raw = (await req.json()) as Record<string, unknown>;
  const parsed = bankDetailsSchema.safeParse({
    accountHolderName: raw["accountHolderName"],
    accountNumber: raw["accountNumber"] ?? String(raw["accountNumberMasked"] ?? "").replace(/\D/g, ""),
    ifscCode: String(raw["ifscCode"] ?? "").toUpperCase(),
    bankName: raw["bankName"],
    upiId: raw["upiId"] ?? "",
  });

  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Invalid bank details", 400);
  }

  const bankDetails = {
    accountHolderName: parsed.data.accountHolderName,
    accountNumberMasked: maskAccountNumber(parsed.data.accountNumber),
    ifscCode: parsed.data.ifscCode.toUpperCase(),
    bankName: parsed.data.bankName,
    upiId: parsed.data.upiId || "",
  };

  const updated = await VendorModel.findOneAndUpdate(
    { id: ctx.vendorId, userId: ctx.user.id },
    { $set: { bankDetails, updatedAt: new Date().toISOString() } },
    { new: true, projection: { _id: 0 } },
  ).lean();
  if (!updated) return fail("Vendor not found", 404);
  return ok(sanitizeVendorForClient(updated as unknown as Record<string, unknown>));
}
