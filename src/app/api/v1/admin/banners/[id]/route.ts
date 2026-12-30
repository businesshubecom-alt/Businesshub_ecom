import { NextResponse } from "next/server";
import { fail, ok, requireAdmin, verifySameOrigin } from "@/lib/api-helpers";
import { AdBannerModel, PromoBannerModel } from "@/models";
import { adBannerSchema, promoBannerSchema } from "@/validations/schemas";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const originErr = verifySameOrigin(req);
  if (originErr) return originErr;

  const admin = await requireAdmin();
  if (admin instanceof NextResponse) return admin;

  const { id } = await params;
  const body = (await req.json()) as { kind?: unknown } & Record<string, unknown>;
  const kind = body.kind === "hero" ? "hero" : body.kind === "ad" ? "ad" : null;
  if (!kind) return fail("Invalid banner kind. Use 'hero' or 'ad'.", 400);

  if (kind === "hero") {
    const parsed = promoBannerSchema.partial().safeParse(body);
    if (!parsed.success) {
      return fail(parsed.error.issues[0]?.message ?? "Invalid hero banner update", 400);
    }
    const updated = await PromoBannerModel.findOneAndUpdate(
      { id },
      { $set: parsed.data },
      { new: true, projection: { _id: 0 } },
    ).lean();
    if (!updated) return fail("Hero banner not found", 404);
    return ok(updated);
  }

  const parsed = adBannerSchema.partial().safeParse(body);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Invalid advertisement banner update", 400);
  }
  const updated = await AdBannerModel.findOneAndUpdate(
    { id },
    { $set: parsed.data },
    { new: true, projection: { _id: 0 } },
  ).lean();
  if (!updated) return fail("Advertisement banner not found", 404);
  return ok(updated);
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const originErr = verifySameOrigin(req);
  if (originErr) return originErr;

  const admin = await requireAdmin();
  if (admin instanceof NextResponse) return admin;

  const { id } = await params;
  const url = new URL(req.url);
  const kind = url.searchParams.get("kind");

  if (kind === "hero") {
    const deleted = await PromoBannerModel.findOneAndDelete({ id }, { projection: { _id: 0 } }).lean();
    if (!deleted) return fail("Hero banner not found", 404);
    return ok({ deleted: true, id });
  }
  if (kind === "ad") {
    const deleted = await AdBannerModel.findOneAndDelete({ id }, { projection: { _id: 0 } }).lean();
    if (!deleted) return fail("Advertisement banner not found", 404);
    return ok({ deleted: true, id });
  }
  return fail("Missing or invalid 'kind' query parameter. Use 'hero' or 'ad'.", 400);
}
