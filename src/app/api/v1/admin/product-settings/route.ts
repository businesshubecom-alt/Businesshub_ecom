import { NextResponse } from "next/server";
import { fail, ok, requireAdmin, verifySameOrigin } from "@/lib/api-helpers";
import { getProductSettings } from "@/lib/product-settings";
import { ProductSettingsModel } from "@/models";
import { productSettingsSchema } from "@/validations/schemas";

export async function GET() {
  const admin = await requireAdmin();
  if (admin instanceof NextResponse) return admin;
  const settings = await getProductSettings();
  return ok(settings);
}

export async function PATCH(req: Request) {
  const csrfError = verifySameOrigin(req);
  if (csrfError) return csrfError;

  const admin = await requireAdmin();
  if (admin instanceof NextResponse) return admin;

  const body = await req.json();
  const parsed = productSettingsSchema.safeParse(body);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Invalid product settings", 400);
  }

  const updated = await ProductSettingsModel.findOneAndUpdate(
    { key: "default" },
    {
      $set: {
        ...parsed.data,
        key: "default",
        updatedAt: new Date().toISOString(),
      },
    },
    { upsert: true, new: true, projection: { _id: 0 } },
  ).lean();

  return ok(updated);
}
