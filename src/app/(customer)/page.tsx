import type { Metadata } from "next";
import { buildCategoryList, isCategoryEffectivelyActive } from "@/lib/category-helpers";
import { ensureSeeded } from "@/lib/seed";
import { AdBannerModel, CategoryModel, ProductModel, PromoBannerModel, VendorModel } from "@/models";
import type { AdvertisementBanner, MasterProduct, PromoBanner, Vendor } from "@/types";
import { HomeView } from "@/components/customer/HomeView";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Bzness Hub — Multi-Vendor Marketplace & Partner Ecosystem",
  description:
    "Shop multi-vendor offers from KYC-verified Indian sellers, earn referral credits, and grow with Bzness Hub memberships.",
};

export default async function HomePage() {
  await ensureSeeded();
  const [rawCategories, rawProducts, rawVendors, rawHeroBanners, rawAdBanners] = await Promise.all([
    CategoryModel.find({}, { _id: 0 }).lean(),
    ProductModel.find({ approvalStatus: "approved" }, { _id: 0 }).lean(),
    VendorModel.find({ approvalStatus: "approved", accountStatus: "active" }, { _id: 0 }).lean(),
    PromoBannerModel.find({ isActive: { $ne: false } }, { _id: 0 }).sort({ sortOrder: 1, id: 1 }).lean(),
    AdBannerModel.find({ isActive: { $ne: false } }, { _id: 0 }).sort({ sortOrder: 1, id: 1 }).lean(),
  ]);

  const toPlain = <T,>(value: unknown): T => JSON.parse(JSON.stringify(value)) as T;
  const plainCategories = toPlain<Array<Record<string, unknown>>>(rawCategories);
  const catById = new Map(plainCategories.map((c) => [String(c["id"]), c]));
  const activeCatIds = new Set(
    plainCategories
      .filter((c) => isCategoryEffectivelyActive(String(c["id"]), catById))
      .map((c) => String(c["id"])),
  );
  const categories = buildCategoryList(plainCategories, { includeInactive: false }).filter(
    (c) => !c.parentCategory,
  );
  const approved = toPlain<MasterProduct[]>(rawProducts).filter(
    (p) => activeCatIds.has(p.categoryId) && (!p.subcategoryId || activeCatIds.has(p.subcategoryId) || !catById.has(p.subcategoryId)),
  );
  const vendors = toPlain<Vendor[]>(rawVendors);
  const heroBanners = toPlain<PromoBanner[]>(rawHeroBanners);
  const adBanners = toPlain<AdvertisementBanner[]>(rawAdBanners);

  const featured = approved.filter((p) => p.isFeatured).slice(0, 4);
  const trending = approved.filter((p) => p.isTrending).slice(0, 4);
  const specialList = approved.filter((p) => p.isSpecialList).slice(0, 4);

  return (
    <HomeView
      banners={heroBanners}
      adBanners={adBanners}
      categories={categories}
      featured={featured}
      trending={trending}
      specialList={specialList}
      vendors={vendors}
    />
  );
}
