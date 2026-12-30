import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

const strongPassword = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(72)
  .regex(/[A-Z]/, "Password must include an uppercase letter")
  .regex(/[a-z]/, "Password must include a lowercase letter")
  .regex(/[0-9]/, "Password must include a number")
  .regex(/[^A-Za-z0-9]/, "Password must include a special character");

export const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, "Enter your full name").max(100),
    email: z.string().trim().email("Enter a valid email address"),
    phone: z.string().trim().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number"),
    role: z.enum(["customer", "vendor"]),
    referralCode: z.string().trim().max(32).optional().or(z.literal("")),
    password: strongPassword,
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const forgotPasswordSchema = z
  .object({
    email: z.string().trim().email("Enter a valid email address"),
    phone: z.string().trim().regex(/^[6-9]\d{9}$/, "Enter your registered 10-digit mobile number"),
    newPassword: strongPassword,
    confirmPassword: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const addressSchema = z.object({
  fullName: z.string().trim().min(2, "Enter recipient name").max(100),
  phone: z.string().trim().regex(/^[6-9]\d{9}$/, "Enter a 10-digit mobile number"),
  line1: z.string().trim().min(3, "Enter street address").max(200),
  line2: z.string().trim().max(200).optional().or(z.literal("")),
  city: z.string().trim().min(2, "Enter city").max(80),
  state: z.string().trim().min(2, "Enter state").max(80),
  pincode: z.string().trim().regex(/^\d{6}$/, "Enter a 6-digit PIN code"),
});

export const vendorProductSchema = z.object({
  name: z.string().trim().min(2, "Enter product name").max(160),
  categoryId: z.string().min(1, "Select a category"),
  subcategoryId: z.string().optional().or(z.literal("")),
  brandId: z.string().min(1, "Select a brand"),
  sku: z.string().trim().min(2, "Enter a SKU code").max(40),
  priceRupees: z.coerce.number().min(1, "Price must be at least ₹1"),
  discountPercent: z.coerce.number().min(0).max(90),
  stock: z.coerce.number().int().min(0, "Stock cannot be negative"),
  deliveryChargeRupees: z.coerce.number().min(0),
  estimatedDeliveryDays: z.string().trim().min(1, "Enter delivery ETA"),
  description: z.string().trim().min(10, "Describe the product (min 10 chars)"),
});

export const categoryAttributeSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Attribute key is required")
    .max(50)
    .regex(/^[a-zA-Z0-9_]+$/, "Attribute key may contain letters, numbers, and underscores"),
  label: z.string().trim().min(1, "Attribute label is required").max(80),
  type: z.enum(["text", "number", "select", "boolean", "checkbox", "radio", "date", "multiselect"]),
  required: z.boolean().default(false),
  options: z.array(z.string().trim().min(1)).default([]),
  unit: z.string().trim().max(30).optional().default(""),
  placeholder: z.string().trim().max(100).optional().default(""),
  attributeSet: z.string().trim().max(80).optional().default(""),
});

export const categorySchema = z.object({
  name: z.string().trim().min(2, "Category name must be at least 2 characters").max(100),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug must use lowercase letters, numbers, and hyphens")
    .optional()
    .or(z.literal("")),
  parentCategory: z.string().trim().nullable().optional(),
  image: z.string().trim().optional().or(z.literal("")),
  description: z.string().trim().max(500).optional().or(z.literal("")),
  attributes: z.array(categoryAttributeSchema).default([]),
  isActive: z.boolean().default(true),
  displayOrder: z.coerce.number().int().min(0).max(9999).default(0),
});

export const bankDetailsSchema = z.object({
  accountHolderName: z.string().trim().min(2, "Enter account holder name"),
  accountNumber: z.string().trim().min(8, "Enter valid account number").max(20),
  ifscCode: z.string().trim().regex(/^[A-Z]{4}0[A-Z0-9]{6}$/, "Enter valid 11-character IFSC code"),
  bankName: z.string().trim().min(2, "Enter bank name"),
  upiId: z.string().trim().optional().or(z.literal("")),
});

export const withdrawalRequestSchema = z.object({
  sourceBucket: z.enum(["withdrawableCommission", "vendorEarnings"]),
  amountRupees: z.coerce.number().min(100, "Minimum withdrawal amount is ₹100"),
});

export const commissionConfigSchema = z
  .object({
    level1Percent: z.coerce.number().min(0).max(50),
    level2Percent: z.coerce.number().min(0).max(50),
    level3Percent: z.coerce.number().min(0).max(50),
    lockDays: z.coerce.number().int().min(0).max(90),
  })
  .refine((v) => v.level1Percent + v.level2Percent + v.level3Percent === 20, {
    message: "Total 3-level commission must equal 20% (default 10% + 5% + 5%)",
    path: ["level3Percent"],
  });

export const contestSchema = z.object({
  title: z.string().trim().min(3, "Enter contest title"),
  contestType: z.enum(["daily_order_draw", "top_referrer", "special_product_buyer"]),
  prizeDescription: z.string().trim().min(3, "Describe the prize"),
  prizeAmountRupees: z.coerce.number().min(1),
  eligibilityRule: z.string().trim().min(5, "Specify eligibility rule"),
  contestDate: z.string().min(4, "Select contest date"),
});

export const VENDOR_BUSINESS_TYPES = [
  "Individual",
  "Proprietorship",
  "Partnership",
  "Private Limited (Pvt Ltd)",
  "LLP",
  "Public Limited",
] as const;

export const vendorRegisterSchema = z
  .object({
    fullName: z.string().trim().min(2, "Enter your full name").max(100),
    email: z.string().trim().email("Enter a valid email address"),
    phone: z.string().trim().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number"),
    businessName: z.string().trim().min(2, "Enter your business/store name").max(120),
    businessType: z.enum(VENDOR_BUSINESS_TYPES),
    businessAddress: z.string().trim().min(5, "Enter your business address").max(250),
    city: z.string().trim().min(2, "Enter your city").max(80),
    password: strongPassword,
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const vendorApplicationSchema = z.object({
  storeName: z.string().trim().min(2, "Enter business/store name").max(120),
  businessType: z.enum(VENDOR_BUSINESS_TYPES),
  storeDescription: z.string().trim().max(500),
  contactEmail: z.string().trim().email("Enter a valid contact email address"),
  contactPhone: z.string().trim().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number"),
  address: z.string().trim().min(5, "Enter business address").max(250),
  city: z.string().trim().min(2, "Enter city").max(80),
});

export const vendorLoginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(5, "Enter your registered email or 10-digit mobile number")
    .refine(
      (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) || /^[6-9]\d{9}$/.test(v),
      "Enter a valid email address or 10-digit mobile number",
    ),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const vendorKycSchema = z.object({
  storeName: z.string().trim().min(2, "Enter business/store name").max(120),
  businessType: z.enum(VENDOR_BUSINESS_TYPES),
  panNumber: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/, "Enter a valid 10-character PAN (e.g. ABCDE1234F)"),
  gstNumber: z
    .string()
    .trim()
    .toUpperCase()
    .optional()
    .or(z.literal(""))
    .refine(
      (v) => !v || /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(v),
      "Enter a valid 15-character GSTIN or leave blank",
    ),
  address: z.string().trim().min(5, "Enter business address").max(250),
  city: z.string().trim().min(2, "Enter city").max(80),
  storeDescription: z.string().trim().min(10, "Describe your store & categories (min 10 chars)").max(500),
  accountHolderName: z.string().trim().min(2, "Enter account holder name").max(120),
  accountNumber: z.string().trim().regex(/^\d{8,20}$/, "Enter valid bank account number (8-20 digits)"),
  ifscCode: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{4}0[A-Z0-9]{6}$/, "Enter valid 11-character IFSC code"),
  bankName: z.string().trim().min(2, "Enter bank name").max(120),
  upiId: z.string().trim().max(100).optional().or(z.literal("")),
});

const safeHrefSchema = z
  .string()
  .trim()
  .min(1, "Enter a destination link")
  .refine(
    (v) => v.startsWith("/") || v.startsWith("https://") || v.startsWith("http://"),
    "Link must start with /, https://, or http://",
  );

const safeImageUrlSchema = z
  .string()
  .trim()
  .refine(
    (v) =>
      v === "" ||
      v.startsWith("/") ||
      v.startsWith("https://") ||
      v.startsWith("http://") ||
      /^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(v),
    "Please upload a valid PNG, JPG, WebP, or GIF image",
  );

export const promoBannerSchema = z.object({
  eyebrow: z.string().trim().min(2, "Enter eyebrow text").max(60),
  title: z.string().trim().min(3, "Enter headline").max(120),
  subtitle: z.string().trim().min(5, "Enter subtitle").max(260),
  ctaLabel: z.string().trim().min(2, "Enter button label").max(40),
  ctaHref: safeHrefSchema,
  imageUrl: safeImageUrlSchema.refine((v) => v.length > 0, "Enter an image URL"),
  sortOrder: z.coerce.number().int().min(1).max(999).default(1),
  isActive: z.boolean().default(true),
});

export const adBannerSchema = z.object({
  badge: z.string().trim().min(2, "Enter badge text").max(60),
  title: z.string().trim().min(3, "Enter headline").max(100),
  description: z.string().trim().min(5, "Enter description").max(220),
  ctaLabel: z.string().trim().min(2, "Enter button label").max(40),
  ctaHref: safeHrefSchema,
  imageUrl: safeImageUrlSchema.default(""),
  theme: z.enum(["navy", "crimson", "royal", "ink"]).default("navy"),
  sortOrder: z.coerce.number().int().min(1).max(999).default(1),
  isActive: z.boolean().default(true),
});

export const productSettingsSchema = z.object({
  taxClasses: z
    .array(
      z.object({
        code: z.string().trim().min(1),
        label: z.string().trim().min(1),
        gstPercent: z.coerce.number().min(0).max(100),
      }),
    )
    .min(1),
  defaultCommissionPercent: z.coerce.number().min(0).max(80),
  tcsPercent: z.coerce.number().min(0).max(10).default(1),
  tdsPercent: z.coerce.number().min(0).max(10).default(0.1),
  taxMode: z.enum(["inclusive", "exclusive"]).default("inclusive"),
  returnPolicies: z
    .array(
      z.object({
        code: z.string().trim().min(1),
        label: z.string().trim().min(1),
        days: z.coerce.number().int().min(0).max(90),
        refundEligible: z.boolean().default(true),
      }),
    )
    .min(1),
  hsnCodes: z
    .array(
      z.object({
        code: z.string().trim().min(2),
        description: z.string().trim().min(1),
        defaultGstPercent: z.coerce.number().min(0).max(100),
      }),
    )
    .default([]),
  autoApproveProducts: z.boolean().default(false),
});

export const attributeSetSchema = z.object({
  name: z.string().trim().min(2, "Enter attribute set name").max(80),
  slug: z.string().trim().max(100).optional(),
  description: z.string().trim().max(240).optional(),
  categoryIds: z.array(z.string()).default([]),
  isActive: z.boolean().default(true),
});

export const productVariantSchema = z.object({
  id: z.string().optional(),
  sku: z.string().trim().min(2, "Variant SKU required").max(60),
  label: z.string().trim().min(1, "Variant label required").max(120),
  attributes: z.record(z.string(), z.string()).default({}),
  mrpRupees: z.coerce.number().min(0).optional(),
  priceRupees: z.coerce.number().positive("Variant price must be > 0"),
  stock: z.coerce.number().int().min(0),
  imageUrl: z.string().trim().optional(),
  imagePublicId: z.string().trim().optional(),
  isActive: z.boolean().default(true),
});

export const fullProductSchema = z
  .object({
    submitAction: z.enum(["draft", "submit"]).default("submit"),
    isEnabled: z.boolean().default(true),
    attributeSetId: z.string().trim().optional().default(""),
    name: z.string().trim().min(2, "Product name is required").max(180),
    slug: z.string().trim().max(140).optional().default(""),
    sku: z.string().trim().max(60).optional().default(""),
    categoryId: z.string().trim().min(1, "Select a category"),
    subcategoryId: z.string().trim().optional().default(""),
    brandId: z.string().trim().min(1, "Select a brand"),
    shortDescription: z.string().trim().max(4000).optional().default(""),
    fullDescription: z.string().trim().max(30000).optional().default(""),
    taxClass: z.string().trim().min(1, "Select a tax class").default("GST_18"),
    mrpRupees: z.coerce.number().min(0, "MRP cannot be negative"),
    sellingPriceRupees: z.coerce.number().positive("Selling price must be greater than 0"),
    quantity: z.coerce.number().int().min(0, "Quantity cannot be negative"),
    stockStatus: z.enum(["in_stock", "out_of_stock", "preorder"]).default("in_stock"),
    lowStockThreshold: z.coerce.number().int().min(0).max(10000).default(5),
    hsnCode: z.string().trim().max(20).optional().default(""),
    weightGrams: z.coerce.number().min(0).max(500000).default(250),
    purchaseLimitPerCustomer: z.coerce.number().int().min(1).max(1000).default(10),
    warehouse: z.string().trim().max(120).optional().default("Primary Warehouse"),
    visibility: z.enum(["catalog", "search", "both", "hidden"]).default("both"),
    countryOfManufacture: z.string().trim().min(2).max(80).default("India"),
    returnPolicyCode: z.string().trim().optional().default("RETURN_7D"),
    refundEligible: z.boolean().default(true),
    regardingPrizeMoney: z.boolean().default(false),
    deliveryChargeRupees: z.coerce.number().min(0).default(0),
    estimatedDeliveryDays: z.string().trim().max(40).default("2–4 days"),
    attributes: z.record(z.string(), z.unknown()).default({}),
    variants: z.array(productVariantSchema).default([]),
    featuredImage: z
      .object({
        url: z.string().trim().min(1),
        publicId: z.string().trim().optional().default(""),
      })
      .nullable()
      .optional(),
    imageAssets: z
      .array(
        z.object({
          id: z.string(),
          url: z.string().trim().min(1),
          publicId: z.string().trim().optional().default(""),
          sortOrder: z.number().int().min(0).default(0),
          isFeatured: z.boolean().default(false),
        }),
      )
      .default([]),
    video: z
      .object({
        url: z.string().trim(),
        publicId: z.string().trim().optional().default(""),
      })
      .nullable()
      .optional(),
    relatedProductIds: z.array(z.string()).max(10, "Max 10 related products").default([]),
    upSellProductIds: z.array(z.string()).max(10, "Max 10 up-sell products").default([]),
    crossSellProductIds: z.array(z.string()).max(10, "Max 10 cross-sell products").default([]),
    seo: z
      .object({
        metaTitle: z.string().trim().max(60, "Meta Title max 60 characters").optional().default(""),
        metaKeywords: z.string().trim().max(250, "Meta Keywords max 250 characters").optional().default(""),
        metaDescription: z.string().trim().max(150, "Meta Description max 150 characters").optional().default(""),
        canonicalUrl: z.string().trim().max(300).optional().default(""),
      })
      .default({ metaTitle: "", metaKeywords: "", metaDescription: "", canonicalUrl: "" }),
    remarks: z.string().trim().max(300).optional().default(""),
    tags: z.array(z.string().trim().min(1).max(40)).max(20).default([]),
    vendorId: z.string().trim().optional(),
  })
  .refine((d) => d.mrpRupees === 0 || d.mrpRupees >= d.sellingPriceRupees, {
    message: "MRP must be greater than or equal to Selling Price",
    path: ["mrpRupees"],
  });
