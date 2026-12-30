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
  type: z.enum(["text", "number", "select", "boolean"]),
  required: z.boolean().default(false),
  options: z.array(z.string().trim().min(1)).default([]),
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

export const vendorApplicationSchema = z.object({
  storeName: z.string().trim().min(2, "Enter business/store name").max(120),
  businessType: z.enum(VENDOR_BUSINESS_TYPES),
  storeDescription: z.string().trim().max(500),
  contactEmail: z.string().trim().email("Enter a valid contact email address"),
  contactPhone: z.string().trim().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number"),
  address: z.string().trim().min(5, "Enter business address").max(250),
  city: z.string().trim().min(2, "Enter city").max(80),
});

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
