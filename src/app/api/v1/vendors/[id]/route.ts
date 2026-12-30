import { NextResponse } from "next/server";
import { fail, ok, requireActiveVendor, verifySameOrigin } from "@/lib/api-helpers";
import { sanitizeVendorForClient } from "@/lib/vendor-auth";
import { VendorModel } from "@/models";

const ALLOWED_PROFILE_FIELDS = [
  "storeName",
  "storeDescription",
  "logoUrl",
  "contactEmail",
  "contactPhone",
  "address",
  "city",
  "businessType",
] as const;

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const csrfError = verifySameOrigin(req);
  if (csrfError) return csrfError;

  const ctx = await requireActiveVendor();
  if (ctx instanceof NextResponse) return ctx;

  const { id } = await params;
  if (ctx.vendorId !== id) {
    return fail("You are not authorized to update another vendor's profile.", 403);
  }

  const body = (await req.json()) as Record<string, unknown>;
  const safePatch: Record<string, unknown> = { updatedAt: new Date().toISOString() };
  for (const field of ALLOWED_PROFILE_FIELDS) {
    if (body[field] !== undefined) {
      safePatch[field] = body[field];
    }
  }
  if (typeof safePatch["storeName"] === "string") {
    safePatch["storeSlug"] = safePatch["storeName"]
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  }

  const updated = await VendorModel.findOneAndUpdate(
    { id: ctx.vendorId, userId: ctx.user.id },
    { $set: safePatch },
    { new: true, projection: { _id: 0 } },
  ).lean();
  if (!updated) return fail("Vendor not found", 404);
  return ok(sanitizeVendorForClient(updated as unknown as Record<string, unknown>));
}
