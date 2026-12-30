import { ok } from "@/lib/api-helpers";
import { getProductSettings } from "@/lib/product-settings";

export async function GET() {
  const settings = await getProductSettings();
  return ok(settings);
}
