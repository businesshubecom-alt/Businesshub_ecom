import { ok } from "@/lib/api-helpers";
import { ensureSeeded } from "@/lib/seed";
import { AdBannerModel, PromoBannerModel } from "@/models";

export const dynamic = "force-dynamic";

export async function GET() {
  await ensureSeeded();

  const [heroBanners, adBanners] = await Promise.all([
    PromoBannerModel.find({ isActive: { $ne: false } }, { _id: 0 }).sort({ sortOrder: 1, id: 1 }).lean(),
    AdBannerModel.find({ isActive: { $ne: false } }, { _id: 0 }).sort({ sortOrder: 1, id: 1 }).lean(),
  ]);

  return ok({ heroBanners, adBanners });
}
