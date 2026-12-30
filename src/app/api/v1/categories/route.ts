import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { ensureSeeded } from "@/lib/seed";
import { fail, ok, requireAdmin, verifySameOrigin } from "@/lib/api-helpers";
import { buildCategoryList, slugifyCategory } from "@/lib/category-helpers";
import { CategoryModel, ProductModel } from "@/models";
import { categorySchema } from "@/validations/schemas";

export async function GET(req: Request) {
  await ensureSeeded();
  const { searchParams } = new URL(req.url);
  const includeInactive = searchParams.get("includeInactive") === "true";
  const withCounts = searchParams.get("withCounts") === "true";
  const parentId = searchParams.get("parentId");
  const rootOnly = searchParams.get("rootOnly") === "true";

  const rawCategories = (await CategoryModel.find({}, { _id: 0 }).lean()) as unknown as Array<
    Record<string, unknown>
  >;

  let productCountByCatId: Map<string, number> | undefined;
  let productCountBySubId: Map<string, number> | undefined;

  if (withCounts) {
    const [facet] = await ProductModel.aggregate<{
      byCategory: Array<{ _id: string; count: number }>;
      bySubcategory: Array<{ _id: string; count: number }>;
    }>([
      {
        $facet: {
          byCategory: [{ $group: { _id: "$categoryId", count: { $sum: 1 } } }],
          bySubcategory: [
            { $match: { subcategoryId: { $nin: [null, ""] } } },
            { $group: { _id: "$subcategoryId", count: { $sum: 1 } } },
          ],
        },
      },
    ]);
    productCountByCatId = new Map((facet?.byCategory ?? []).map((r) => [String(r._id), r.count]));
    productCountBySubId = new Map((facet?.bySubcategory ?? []).map((r) => [String(r._id), r.count]));
  }

  let categories = buildCategoryList(rawCategories, {
    includeInactive,
    ...(productCountByCatId ? { productCountByCatId } : {}),
    ...(productCountBySubId ? { productCountBySubId } : {}),
  });

  if (parentId !== null) {
    categories = categories.filter((c) => (c.parentCategory ?? "") === parentId);
  } else if (rootOnly) {
    categories = categories.filter((c) => !c.parentCategory);
  }

  return ok(categories);
}

export async function POST(req: Request) {
  const csrfError = verifySameOrigin(req);
  if (csrfError) return csrfError;

  const admin = await requireAdmin();
  if (admin instanceof NextResponse) return admin;

  const body = (await req.json()) as Record<string, unknown>;
  const parsed = categorySchema.safeParse(body);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Invalid category data", 400);
  }

  const slug = parsed.data.slug?.trim() || slugifyCategory(parsed.data.name);
  if (!slug) return fail("Unable to generate a valid slug from category name.", 400);

  const duplicate = await CategoryModel.findOne({ slug }).lean();
  if (duplicate) {
    return fail(`A category with slug "${slug}" already exists.`, 409);
  }

  const parentId = parsed.data.parentCategory?.trim() || null;
  if (parentId) {
    const parentDoc = await CategoryModel.findOne({ id: parentId }).lean();
    if (!parentDoc) return fail("Selected parent category does not exist.", 404);
  }

  const id = `cat-${crypto.randomUUID().slice(0, 8)}`;
  const now = new Date().toISOString();
  const image = parsed.data.image?.trim() ?? "";

  const created = await CategoryModel.create({
    id,
    name: parsed.data.name,
    slug,
    parentCategory: parentId,
    image,
    imageUrl: image,
    description: parsed.data.description ?? "",
    attributes: parsed.data.attributes ?? [],
    isActive: parsed.data.isActive ?? true,
    displayOrder: parsed.data.displayOrder ?? 0,
    subcategories: [],
    createdAt: now,
    updatedAt: now,
  });

  if (parentId) {
    await CategoryModel.updateOne(
      { id: parentId },
      { $push: { subcategories: { id, name: parsed.data.name, slug } } },
    );
  }

  const { _id, ...rest } = created.toObject();
  void _id;
  return ok(rest, 201);
}
