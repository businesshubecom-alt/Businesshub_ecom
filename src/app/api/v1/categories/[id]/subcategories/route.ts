import { NextResponse } from "next/server";
import { ensureSeeded } from "@/lib/seed";
import { ok } from "@/lib/api-helpers";
import { buildCategoryList } from "@/lib/category-helpers";
import { CategoryModel } from "@/models";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  await ensureSeeded();
  const { id } = await params;
  const { searchParams } = new URL(req.url);
  const includeInactive = searchParams.get("includeInactive") === "true";

  const rawCategories = (await CategoryModel.find({}, { _id: 0 }).lean()) as unknown as Array<
    Record<string, unknown>
  >;
  const target = rawCategories.find((c) => c["id"] === id || c["slug"] === id);
  if (!target) {
    return NextResponse.json({ success: false, message: "Parent category not found" }, { status: 404 });
  }

  const all = buildCategoryList(rawCategories, { includeInactive });
  const targetObj = all.find((c) => c.id === String(target["id"]));
  return ok(targetObj?.subcategories ?? []);
}

