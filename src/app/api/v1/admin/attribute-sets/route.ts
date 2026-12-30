import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { fail, ok, requireAdmin, verifySameOrigin } from "@/lib/api-helpers";
import { slugifyCategory } from "@/lib/category-helpers";
import { getAttributeSets } from "@/lib/product-settings";
import { AttributeSetModel } from "@/models";
import { attributeSetSchema } from "@/validations/schemas";

export async function GET() {
  const admin = await requireAdmin();
  if (admin instanceof NextResponse) return admin;
  const sets = await getAttributeSets();
  return ok(sets);
}

export async function POST(req: Request) {
  const csrfError = verifySameOrigin(req);
  if (csrfError) return csrfError;

  const admin = await requireAdmin();
  if (admin instanceof NextResponse) return admin;

  const parsed = attributeSetSchema.safeParse(await req.json());
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Invalid attribute set", 400);

  const slug = slugifyCategory(parsed.data.slug || parsed.data.name);
  const existing = await AttributeSetModel.findOne({ slug }).lean();
  if (existing) return fail("An attribute set with this slug already exists.", 409);

  const created = await AttributeSetModel.create({
    id: `attrset-${crypto.randomUUID().slice(0, 8)}`,
    name: parsed.data.name,
    slug,
    description: parsed.data.description ?? "",
    categoryIds: parsed.data.categoryIds ?? [],
    isActive: parsed.data.isActive,
    createdAt: new Date().toISOString(),
  });
  const { _id, ...rest } = created.toObject();
  void _id;
  return ok(rest, 201);
}
