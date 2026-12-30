import { connectToDatabase } from "@/lib/mongodb";
import { AttributeSetModel, ProductSettingsModel } from "@/models";
import type { AttributeSet, ProductSettings } from "@/types";

export const DEFAULT_PRODUCT_SETTINGS: ProductSettings = {
  key: "default",
  taxClasses: [
    { code: "GST_0", label: "GST Exempt (0%)", gstPercent: 0 },
    { code: "GST_5", label: "GST 5%", gstPercent: 5 },
    { code: "GST_12", label: "GST 12%", gstPercent: 12 },
    { code: "GST_18", label: "GST 18%", gstPercent: 18 },
    { code: "GST_28", label: "GST 28%", gstPercent: 28 },
  ],
  defaultCommissionPercent: 10,
  tcsPercent: 1,
  tdsPercent: 0.1,
  taxMode: "inclusive",
  returnPolicies: [
    { code: "NO_RETURN", label: "No Return / Non-Returnable", days: 0, refundEligible: false },
    { code: "RETURN_7D", label: "7 Days Easy Return & Refund", days: 7, refundEligible: true },
    { code: "RETURN_10D", label: "10 Days Replacement Only", days: 10, refundEligible: false },
    { code: "RETURN_15D", label: "15 Days Return & Refund", days: 15, refundEligible: true },
    { code: "RETURN_30D", label: "30 Days Extended Return", days: 30, refundEligible: true },
  ],
  hsnCodes: [
    { code: "8517", description: "Smartphones & Telecom Devices", defaultGstPercent: 18 },
    { code: "8518", description: "Headphones, Speakers & Audio Gear", defaultGstPercent: 18 },
    { code: "6109", description: "T-Shirts, Knitted Apparel & Garments", defaultGstPercent: 5 },
    { code: "6205", description: "Men's & Women's Shirts", defaultGstPercent: 12 },
    { code: "6403", description: "Footwear & Shoes", defaultGstPercent: 12 },
    { code: "9403", description: "Furniture & Home Decor", defaultGstPercent: 18 },
    { code: "8509", description: "Kitchen Appliances & Mixers", defaultGstPercent: 18 },
    { code: "2106", description: "Packaged Grocery & Food Items", defaultGstPercent: 5 },
    { code: "9506", description: "Sports & Fitness Equipment", defaultGstPercent: 12 },
  ],
  autoApproveProducts: false,
  updatedAt: new Date().toISOString(),
};

export const DEFAULT_ATTRIBUTE_SETS: Omit<AttributeSet, "createdAt">[] = [
  {
    id: "attrset-default",
    name: "Default",
    slug: "default",
    description: "General product attributes",
    categoryIds: [],
    isActive: true,
  },
  {
    id: "attrset-electronics",
    name: "Electronics",
    slug: "electronics",
    description: "Brand, Model, RAM, Storage, Colour, Warranty, Connectivity",
    categoryIds: ["cat-elec"],
    isActive: true,
  },
  {
    id: "attrset-fashion",
    name: "Fashion & Clothing",
    slug: "fashion-clothing",
    description: "Brand, Size, Colour, Fabric, Gender, Pattern",
    categoryIds: ["cat-fashion"],
    isActive: true,
  },
  {
    id: "attrset-home",
    name: "Home & Furniture",
    slug: "home-furniture",
    description: "Material, Dimensions, Colour, Weight, Assembly Required",
    categoryIds: ["cat-home"],
    isActive: true,
  },
  {
    id: "attrset-sports",
    name: "Sports & Fitness",
    slug: "sports-fitness",
    description: "Brand, Weight, Material, Usage Level",
    categoryIds: ["cat-sports"],
    isActive: true,
  },
];

export async function getProductSettings(): Promise<ProductSettings> {
  await connectToDatabase();
  let doc = await ProductSettingsModel.findOne({ key: "default" }, { _id: 0 }).lean();
  if (!doc) {
    const created = await ProductSettingsModel.create(DEFAULT_PRODUCT_SETTINGS);
    const { _id, ...rest } = created.toObject();
    void _id;
    doc = rest;
  }
  return JSON.parse(JSON.stringify(doc)) as ProductSettings;
}

export async function getAttributeSets(): Promise<AttributeSet[]> {
  await connectToDatabase();
  let docs = await AttributeSetModel.find({}, { _id: 0 }).sort({ name: 1 }).lean();
  if (!docs.length) {
    await AttributeSetModel.insertMany(
      DEFAULT_ATTRIBUTE_SETS.map((s) => ({ ...s, createdAt: new Date().toISOString() })),
    );
    docs = await AttributeSetModel.find({}, { _id: 0 }).sort({ name: 1 }).lean();
  }
  return JSON.parse(JSON.stringify(docs)) as AttributeSet[];
}
