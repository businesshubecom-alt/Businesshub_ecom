import { NextResponse } from "next/server";
import { ensureSeeded } from "@/lib/seed";
import { fail, ok, requireAdmin, verifySameOrigin } from "@/lib/api-helpers";
import { slugifyCategory } from "@/lib/category-helpers";
import { CategoryModel, ProductModel } from "@/models";
import { categorySchema } from "@/validations/schemas";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  await ensureSeeded();
  const { id } = await params;
  const doc = await CategoryModel.findOne({ $or: [{ id }, { slug: id }] }, { _id: 0 }).lean();
  if (!doc) return fail("Category not found", 404);
  return ok(doc);
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const csrfError = verifySameOrigin(req);
  if (csrfError) return csrfError;

  const admin = await requireAdmin();
  if (admin instanceof NextResponse) return admin;

  const { id } = await params;
  const existing = await CategoryModel.findOne({ id });
  if (!existing) return fail("Category not found", 404);

  const body = (await req.json()) as Record<string, unknown>;

  if (Object.keys(body).length === 1 && typeof body["isActive"] === "boolean") {
    existing.isActive = body["isActive"];
    existing.updatedAt = new Date().toISOString();
    await existing.save();
    const { _id, ...rest } = existing.toObject();
    void _id;
    return ok(rest);
  }

  const parsed = categorySchema.partial().safeParse(body);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Invalid category update payload", 400);
  }

  const nextName = parsed.data.name ?? existing.name;
  const nextSlug =
    parsed.data.slug !== undefined
      ? parsed.data.slug.trim() || slugifyCategory(nextName)
      : existing.slug;

  if (nextSlug !== existing.slug) {
    const duplicate = await CategoryModel.findOne({ slug: nextSlug, id: { $ne: id } }).lean();
    if (duplicate) return fail(`Slug "${nextSlug}" is already used by another category.`, 409);
  }

  const oldParentId = (existing.parentCategory as string | null) ?? null;
  const nextParentId =
    parsed.data.parentCategory !== undefined
      ? parsed.data.parentCategory?.trim() || null
      : oldParentId;

  if (nextParentId === id) {
    return fail("A category cannot be its own parent.", 400);
  }
  if (nextParentId) {
    const parentDoc = await CategoryModel.findOne({ id: nextParentId }).lean();
    if (!parentDoc) return fail("Selected parent category does not exist.", 404);
  }

  existing.name = nextName;
  existing.slug = nextSlug;
  existing.parentCategory = nextParentId;
  if (parsed.data.image !== undefined) {
    existing.image = parsed.data.image;
    existing.imageUrl = parsed.data.image;
  }
  if (parsed.data.description !== undefined) existing.description = parsed.data.description;
  if (parsed.data.attributes !== undefined) existing.attributes = parsed.data.attributes;
  if (parsed.data.isActive !== undefined) existing.isActive = parsed.data.isActive;
  if (parsed.data.displayOrder !== undefined) existing.displayOrder = parsed.data.displayOrder;
  existing.updatedAt = new Date().toISOString();
  await existing.save();

  await ProductModel.updateMany(
    { categoryId: id },
    { $set: { categoryName: nextName, categorySlug: nextSlug } },
  );
  await ProductModel.updateMany(
    { subcategoryId: id },
    { $set: { subcategoryName: nextName } },
  );

  if (oldParentId && oldParentId !== nextParentId) {
    await CategoryModel.updateOne({ id: oldParentId }, { $pull: { subcategories: { id } } });
  }
  if (nextParentId) {
    await CategoryModel.updateOne({ id: nextParentId }, { $pull: { subcategories: { id } } });
    await CategoryModel.updateOne(
      { id: nextParentId },
      { $push: { subcategories: { id, name: nextName, slug: nextSlug } } },
    );
  }

  const { _id, ...rest } = existing.toObject();
  void _id;
  return ok(rest);
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const csrfError = verifySameOrigin(req);
  if (csrfError) return csrfError;

  const admin = await requireAdmin();
  if (admin instanceof NextResponse) return admin;

  const { id } = await params;
  const { searchParams } = new URL(req.url);
  const reassignTo = searchParams.get("reassignTo")?.trim() || null;

  const existing = await CategoryModel.findOne({ id }).lean();
  if (!existing) return fail("Category not found", 404);

  const childCount = await CategoryModel.countDocuments({ parentCategory: id });
  if (childCount > 0) {
    return fail(
      `Cannot delete category with ${childCount} nested subcategor${childCount === 1 ? "y" : "ies"}. Delete or move them first.`,
      409,
    );
  }

  const productCount = await ProductModel.countDocuments({
    $or: [{ categoryId: id }, { subcategoryId: id }],
  });

  if (productCount > 0) {
    if (!reassignTo) {
      return fail(
        `Cannot delete category containing ${productCount} product(s). Provide reassignTo to move products first.`,
        409,
      );
    }
    if (reassignTo === id) {
      return fail("Cannot reassign products to the category being deleted.", 400);
    }
    const targetCat = await CategoryModel.findOne({ id: reassignTo }).lean();
    if (!targetCat) return fail("Target reassignment category not found.", 404);

    await ProductModel.updateMany(
      { categoryId: id },
      {
        $set: {
          categoryId: String(targetCat.id),
          categoryName: String(targetCat.name),
          categorySlug: String(targetCat.slug),
        },
      },
    );
    await ProductModel.updateMany(
      { subcategoryId: id },
      { $set: { subcategoryId: null, subcategoryName: null } },
    );
  }

  if (existing.parentCategory) {
    await CategoryModel.updateOne(
      { id: String(existing.parentCategory) },
      { $pull: { subcategories: { id } } },
    );
  }

  await CategoryModel.deleteOne({ id });
  return ok({ deleted: true, reassignedProducts: productCount > 0 ? productCount : 0 });
}

