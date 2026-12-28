import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { ensureSeeded } from "@/lib/seed";
import { fail, ok, requireAdmin } from "@/lib/api-helpers";
import { CategoryModel } from "@/models";

export async function GET() {
  await ensureSeeded();
  const categories = await CategoryModel.find({}, { _id: 0 }).lean();
  return ok(categories);
}

export async function POST(req: Request) {
  const admin = await requireAdmin();
  if (admin instanceof NextResponse) return admin;
  const body = (await req.json()) as { name?: string };
  const name = body.name?.trim() ?? "";
  if (!name) return fail("Category name is required", 400);
  const created = await CategoryModel.create({
    id: `cat-${crypto.randomUUID().slice(0, 6)}`,
    name,
    slug: name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
    subcategories: [],
  });
  const { _id, ...rest } = created.toObject();
  return ok(rest, 201);
}
