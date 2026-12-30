import { ensureSeeded } from "@/lib/seed";
import { fail, ok } from "@/lib/api-helpers";
import { CategoryModel } from "@/models";
import type { CategoryAttribute } from "@/types";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  await ensureSeeded();
  const { id } = await params;

  const rawCategories = (await CategoryModel.find({}, { _id: 0 }).lean()) as unknown as Array<
    Record<string, unknown>
  >;
  const byId = new Map(rawCategories.map((c) => [String(c["id"]), c]));
  const target = rawCategories.find((c) => c["id"] === id || c["slug"] === id);
  if (!target) return fail("Category not found", 404);

  const chain: Array<Record<string, unknown>> = [];
  const visited = new Set<string>();
  let curr: Record<string, unknown> | undefined = target;
  while (curr && !visited.has(String(curr["id"]))) {
    visited.add(String(curr["id"]));
    chain.unshift(curr);
    const parentId: unknown = curr["parentCategory"];
    curr = typeof parentId === "string" && parentId ? byId.get(parentId) : undefined;
  }

  const merged = new Map<string, CategoryAttribute>();
  for (const node of chain) {
    const attrs = Array.isArray(node["attributes"]) ? (node["attributes"] as CategoryAttribute[]) : [];
    for (const attr of attrs) {
      merged.set(attr.name, attr);
    }
  }

  return ok(Array.from(merged.values()));
}

