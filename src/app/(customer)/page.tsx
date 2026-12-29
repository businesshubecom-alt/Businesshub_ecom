import type { Metadata } from "next";
import { ensureSeeded } from "@/lib/seed";
import { CategoryModel, ProductModel, VendorModel } from "@/models";
import { mockPromoBanners } from "@/services/mocks/db";
import type { Category, MasterProduct, Vendor } from "@/types";
import { HomeView } from "@/components/customer/HomeView";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Bzness Hub — Multi-Vendor Marketplace & Partner Ecosystem",
  description:
    "Shop multi-vendor offers from KYC-verified Indian sellers, earn referral credits, and grow with Bzness Hub memberships.",
};

export default async function HomePage() {
  await ensureSeeded();
  const [rawCategories, rawProducts, rawVendors] = await Promise.all([
    CategoryModel.find({}, { _id: 0 }).lean(),
    ProductModel.find({ approvalStatus: "approved" }, { _id: 0 }).lean(),
    VendorModel.find({ approvalStatus: "approved", accountStatus: "active" }, { _id: 0 }).lean(),
  ]);

  const toPlain = <T,>(value: unknown): T => JSON.parse(JSON.stringify(value)) as T;
  const categories = toPlain<Category[]>(rawCategories);
  const approved = toPlain<MasterProduct[]>(rawProducts);
  const vendors = toPlain<Vendor[]>(rawVendors);

  const featured = approved.filter((p) => p.isFeatured).slice(0, 4);
  const trending = approved.filter((p) => p.isTrending).slice(0, 4);
  const specialList = approved.filter((p) => p.isSpecialList).slice(0, 4);

  return (
    <HomeView
      banners={mockPromoBanners}
      categories={categories}
      featured={featured}
      trending={trending}
      specialList={specialList}
      vendors={vendors}
    />
  );
}
