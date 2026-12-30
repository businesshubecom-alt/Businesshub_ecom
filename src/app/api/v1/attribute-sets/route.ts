import { ok } from "@/lib/api-helpers";
import { getAttributeSets } from "@/lib/product-settings";

export async function GET() {
  const sets = await getAttributeSets();
  return ok(sets.filter((s) => s.isActive !== false));
}
