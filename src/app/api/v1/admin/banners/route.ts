import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { fail, ok, requireAdmin, verifySameOrigin } from "@/lib/api-helpers";
import { AdBannerModel, PromoBannerModel } from "@/models";
import { adBannerSchema, promoBannerSchema } from "@/validations/schemas";

export async function GET() {
  const admin = await requireAdmin();
  if (admin instanceof NextResponse) return admin;

  const [heroBanners, adBanners] = await Promise.all([
    PromoBannerModel.find({}, { _id: 0 }).sort({ sortOrder: 1, id: 1 }).lean(),
    AdBannerModel.find({}, { _id: 0 }).sort({ sortOrder: 1, id: 1 }).lean(),
  ]);

  return ok({ heroBanners, adBanners });
}

export async function POST(req: Request) {
  const originErr = verifySameOrigin(req);
  if (originErr) return originErr;

  const admin = await requireAdmin();
  if (admin instanceof NextResponse) return admin;

  const body = (await req.json()) as { kind?: unknown } & Record<string, unknown>;
  const kind = body.kind === "hero" ? "hero" : body.kind === "ad" ? "ad" : null;
  if (!kind) return fail("Invalid banner kind. Use 'hero' or 'ad'.", 400);

  if (kind === "hero") {
    const parsed = promoBannerSchema.safeParse(body);
    if (!parsed.success) {
      return fail(parsed.error.issues[0]?.message ?? "Invalid hero banner details", 400);
    }
    const created = await PromoBannerModel.create({
      id: `banner-${crypto.randomUUID().slice(0, 6)}`,
      ...parsed.data,
    });
    const { _id, ...rest } = created.toObject();
    return ok(rest, 201);
  }

  const parsed = adBannerSchema.safeParse(body);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Invalid advertisement banner details", 400);
  }
  const created = await AdBannerModel.create({
    id: `ad-${crypto.randomUUID().slice(0, 6)}`,
    ...parsed.data,
  });
  const { _id, ...rest } = created.toObject();
  return ok(rest, 201);
}
