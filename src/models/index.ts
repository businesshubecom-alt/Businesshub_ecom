import mongoose, { Schema, type Model } from "mongoose";

function createModel<T>(name: string, schema: Schema<T>): Model<T> {
  if (process.env.NODE_ENV !== "production" && mongoose.models[name]) {
    mongoose.deleteModel(name);
  }
  return (mongoose.models[name] as Model<T> | undefined) ?? mongoose.model<T>(name, schema);
}

const UserSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    fullName: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true, index: true },
    phone: { type: String, required: true },
    passwordHash: { type: String, default: null },
    password: { type: String, default: null },
    avatarUrl: { type: String, default: null },
    profileImage: { type: String, default: null },
    role: { type: String, enum: ["customer", "vendor", "admin"], default: "customer" },
    roles: { type: [String], default: ["customer"] },
    status: { type: String, enum: ["active", "inactive", "suspended"], default: "active" },
    isActive: { type: Boolean, default: true },
    isBlocked: { type: Boolean, default: false },
    failedLoginAttempts: { type: Number, default: 0 },
    lockUntil: { type: Date, default: null },
    referralCode: { type: String, required: true, unique: true },
    referredByCode: { type: String, default: null },
    membershipActive: { type: Boolean, default: false },
    membershipPlanId: { type: String, default: null },
    membershipExpiresAt: { type: String, default: null },
    wishlistIds: { type: [String], default: [] },
    createdAt: { type: String, required: true },
  },
  { versionKey: false },
);

const RefreshTokenSchema = new Schema(
  {
    userId: { type: String, required: true, index: true },
    tokenHash: { type: String, required: true, unique: true, index: true },
    expiresAt: { type: Date, required: true },
    revokedAt: { type: Date, default: null },
    createdAt: { type: Date, default: Date.now },
  },
  { versionKey: false },
);
RefreshTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const AddressSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    userId: { type: String, required: true, index: true },
    fullName: { type: String, required: true },
    phone: { type: String, required: true },
    line1: { type: String, required: true },
    line2: { type: String, default: "" },
    city: { type: String, required: true },
    state: { type: String, required: true },
    pincode: { type: String, required: true },
    isDefault: { type: Boolean, default: false },
  },
  { versionKey: false },
);

const CategoryAttributeSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    label: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: ["text", "number", "select", "boolean", "checkbox", "radio", "date", "multiselect"],
      default: "text",
    },
    required: { type: Boolean, default: false },
    options: { type: [String], default: [] },
    unit: { type: String, default: "" },
    placeholder: { type: String, default: "" },
    attributeSet: { type: String, default: "" },
  },
  { _id: false },
);

const CategorySchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    parentCategory: { type: String, default: null, index: true },
    imageUrl: { type: String, default: "" },
    image: { type: String, default: "" },
    description: { type: String, default: "" },
    attributes: { type: [CategoryAttributeSchema], default: [] },
    isActive: { type: Boolean, default: true, index: true },
    displayOrder: { type: Number, default: 0, index: true },
    subcategories: {
      type: [new Schema({ id: String, name: String, slug: String }, { _id: false })],
      default: [],
    },
    createdAt: { type: String, default: () => new Date().toISOString() },
    updatedAt: { type: String, default: null },
  },
  { versionKey: false },
);

const BrandSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    logoUrl: { type: String },
  },
  { versionKey: false },
);

const VendorSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, unique: true, index: true },
    vendorCode: { type: String, required: true, unique: true },
    storeName: { type: String, required: true },
    storeSlug: { type: String, required: true },
    businessType: { type: String, default: "Proprietorship" },
    storeDescription: { type: String, default: "" },
    logoUrl: { type: String, default: null },
    contactEmail: { type: String, required: true },
    contactPhone: { type: String, required: true },
    address: { type: String, required: true },
    city: { type: String, required: true },
    approvalStatus: {
      type: String,
      enum: ["pending", "pending_kyc", "under_review", "info_requested", "approved", "rejected"],
      default: "pending_kyc",
    },
    kycStatus: {
      type: String,
      enum: ["not_submitted", "pending_kyc", "under_review", "approved", "rejected"],
      default: "pending_kyc",
    },
    accountStatus: {
      type: String,
      enum: ["pending_kyc", "under_review", "approved", "rejected", "active", "inactive", "suspended"],
      default: "pending_kyc",
    },
    panNumber: { type: String, default: null },
    gstNumber: { type: String, default: null },
    kycDocuments: {
      type: [
        new Schema(
          {
            id: String,
            name: String,
            docType: { type: String, default: "supporting" },
            url: String,
            publicId: { type: String, default: "" },
            mimeType: { type: String, default: "" },
            sizeBytes: { type: Number, default: 0 },
            verified: { type: Boolean, default: false },
            uploadedAt: { type: String, default: "" },
          },
          { _id: false },
        ),
      ],
      default: [],
    },
    bankDetails: {
      type: new Schema(
        {
          accountHolderName: String,
          accountNumberMasked: String,
          ifscCode: String,
          bankName: String,
          upiId: String,
        },
        { _id: false },
      ),
      required: false,
    },
    approvalHistory: {
      type: [
        new Schema(
          {
            action: { type: String, required: true },
            status: { type: String, required: true },
            reason: { type: String, default: null },
            adminId: { type: String, default: null },
            timestamp: { type: String, required: true },
          },
          { _id: false },
        ),
      ],
      default: [],
    },
    approvedAt: { type: String, default: null },
    approvedByAdminId: { type: String, default: null },
    rejectedAt: { type: String, default: null },
    rejectedByAdminId: { type: String, default: null },
    ratingAvg: { type: Number, default: 0 },
    totalSalesPaise: { type: Number, default: 0 },
    totalOrders: { type: Number, default: 0 },
    rejectionReason: { type: String, default: null },
    createdAt: { type: String, required: true },
    updatedAt: { type: String, default: null },
  },
  { versionKey: false },
);

const NotificationSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    vendorId: { type: String, default: null, index: true },
    type: {
      type: String,
      enum: ["order", "product", "kyc", "settlement", "admin"],
      default: "admin",
    },
    title: { type: String, required: true },
    message: { type: String, required: true },
    isRead: { type: Boolean, default: false },
    createdAt: { type: String, required: true },
  },
  { versionKey: false },
);

const ProductSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    slug: { type: String, required: true, index: true },
    sku: { type: String, sparse: true, unique: true, index: true },
    vendorId: { type: String, index: true },
    isEnabled: { type: Boolean, default: true },
    attributeSetId: { type: String, default: "" },
    shortDescription: { type: String, default: "" },
    fullDescription: { type: String, default: "" },
    description: { type: String, default: "" },
    categoryId: { type: String, required: true, index: true },
    categoryName: { type: String, required: true },
    categorySlug: { type: String, required: true, index: true },
    subcategoryId: { type: String, index: true },
    subcategoryName: { type: String },
    brandId: { type: String, required: true },
    brandName: { type: String, required: true },
    images: { type: [String], default: [] },
    featuredImage: { type: Schema.Types.Mixed, default: null },
    imageAssets: { type: [Schema.Types.Mixed], default: [] },
    video: { type: Schema.Types.Mixed, default: null },
    specifications: { type: Schema.Types.Mixed, default: {} },
    attributes: { type: Schema.Types.Mixed, default: {} },
    pricing: { type: Schema.Types.Mixed, default: null },
    tax: { type: Schema.Types.Mixed, default: null },
    commission: { type: Schema.Types.Mixed, default: null },
    inventory: { type: Schema.Types.Mixed, default: null },
    visibility: { type: String, enum: ["catalog", "search", "both", "hidden"], default: "both" },
    countryOfManufacture: { type: String, default: "India" },
    returnPolicy: { type: Schema.Types.Mixed, default: null },
    refundEligible: { type: Boolean, default: true },
    regardingPrizeMoney: { type: Boolean, default: false },
    relatedProductIds: { type: [String], default: [] },
    upSellProductIds: { type: [String], default: [] },
    crossSellProductIds: { type: [String], default: [] },
    seo: { type: Schema.Types.Mixed, default: {} },
    remarks: { type: String, default: "" },
    tags: { type: [String], default: [] },
    customOptions: { type: [Schema.Types.Mixed], default: [] },
    variants: { type: [Schema.Types.Mixed], default: [] },
    offers: { type: [Schema.Types.Mixed], default: [] },
    reviews: { type: [Schema.Types.Mixed], default: [] },
    ratingAvg: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
    soldCount: { type: Number, default: 0 },
    isFeatured: { type: Boolean, default: false },
    isTrending: { type: Boolean, default: false },
    isSpecialList: { type: Boolean, default: false },
    status: {
      type: String,
      enum: ["draft", "pending", "approved", "rejected", "inactive"],
      default: "pending",
      index: true,
    },
    approvalStatus: { type: String, enum: ["approved", "pending", "rejected"], default: "pending" },
    rejectionReason: { type: String, default: null },
    createdAt: { type: String, required: true },
    updatedAt: { type: String, default: null },
  },
  { versionKey: false },
);
ProductSchema.index({ approvalStatus: 1, categoryId: 1, createdAt: -1 });
ProductSchema.index({ approvalStatus: 1, subcategoryId: 1, soldCount: -1 });
ProductSchema.index({ vendorId: 1, status: 1, createdAt: -1 });

const ProductSettingsSchema = new Schema(
  {
    key: { type: String, required: true, unique: true, default: "default" },
    taxClasses: {
      type: [
        new Schema(
          { code: String, label: String, gstPercent: Number },
          { _id: false },
        ),
      ],
      default: [],
    },
    defaultCommissionPercent: { type: Number, default: 10 },
    tcsPercent: { type: Number, default: 1 },
    tdsPercent: { type: Number, default: 0.1 },
    taxMode: { type: String, enum: ["inclusive", "exclusive"], default: "inclusive" },
    returnPolicies: {
      type: [
        new Schema(
          { code: String, label: String, days: Number, refundEligible: Boolean },
          { _id: false },
        ),
      ],
      default: [],
    },
    hsnCodes: {
      type: [
        new Schema(
          { code: String, description: String, defaultGstPercent: Number },
          { _id: false },
        ),
      ],
      default: [],
    },
    autoApproveProducts: { type: Boolean, default: false },
    updatedAt: { type: String, default: () => new Date().toISOString() },
  },
  { versionKey: false },
);

const AttributeSetSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, default: "" },
    categoryIds: { type: [String], default: [] },
    isActive: { type: Boolean, default: true },
    createdAt: { type: String, default: () => new Date().toISOString() },
  },
  { versionKey: false },
);

const ProductApprovalHistorySchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    productId: { type: String, required: true, index: true },
    action: {
      type: String,
      enum: ["submitted", "approved", "rejected", "deactivated", "reactivated", "updated", "draft_saved"],
      required: true,
    },
    previousStatus: { type: String, default: "" },
    nextStatus: { type: String, required: true },
    reason: { type: String, default: null },
    actorUserId: { type: String, default: "" },
    actorRole: { type: String, default: "" },
    createdAt: { type: String, required: true },
  },
  { versionKey: false },
);

const CartSchema = new Schema(
  {
    userId: { type: String, required: true, unique: true, index: true },
    items: { type: [Schema.Types.Mixed], default: [] },
  },
  { versionKey: false },
);

const OrderSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    orderNumber: { type: String, required: true, unique: true },
    customerId: { type: String, required: true, index: true },
    customerName: { type: String, required: true },
    address: { type: Schema.Types.Mixed, required: true },
    subOrders: { type: [Schema.Types.Mixed], default: [] },
    subtotalPaise: { type: Number, required: true },
    deliveryTotalPaise: { type: Number, required: true },
    discountPaise: { type: Number, default: 0 },
    referralCreditAppliedPaise: { type: Number, default: 0 },
    walletAppliedPaise: { type: Number, default: 0 },
    payablePaise: { type: Number, required: true },
    paymentGateway: { type: String, required: true },
    paymentStatus: { type: String, required: true },
    paymentReference: { type: String, default: null },
    status: { type: String, required: true },
    createdAt: { type: String, required: true },
  },
  { versionKey: false },
);

const MembershipPlanSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    description: { type: String, default: "" },
    pricePaise: { type: Number, required: true },
    durationDays: { type: Number, required: true },
    benefits: { type: [String], default: [] },
    isPopular: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
  },
  { versionKey: false },
);

const SubscriptionSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    userId: { type: String, required: true, index: true },
    planId: { type: String, required: true },
    planName: { type: String, required: true },
    status: { type: String, required: true },
    startsAt: { type: String, required: true },
    expiresAt: { type: String, required: true },
    autoRenew: { type: Boolean, default: true },
  },
  { versionKey: false },
);

const ReferralSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    userId: { type: String, required: true },
    name: { type: String, required: true },
    email: { type: String, required: true },
    referralCode: { type: String, required: true },
    sponsorCode: { type: String, required: true, index: true },
    level: { type: Number, required: true },
    membershipActive: { type: Boolean, default: false },
    eligibleForReward: { type: Boolean, default: false },
    rewardPaise: { type: Number, default: 0 },
    joinedAt: { type: String, required: true },
  },
  { versionKey: false },
);

const CommissionConfigSchema = new Schema(
  {
    key: { type: String, required: true, unique: true },
    level1Percent: { type: Number, required: true },
    level2Percent: { type: Number, required: true },
    level3Percent: { type: Number, required: true },
    totalPercent: { type: Number, required: true },
    lockDays: { type: Number, required: true },
    updatedAt: { type: String, required: true },
  },
  { versionKey: false },
);

const CommissionRecordSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    beneficiaryId: { type: String, required: true, index: true },
    beneficiaryName: { type: String, required: true },
    sourceUserId: { type: String, required: true },
    sourceUserName: { type: String, required: true },
    level: { type: Number, required: true },
    ratePercent: { type: Number, required: true },
    amountPaise: { type: Number, required: true },
    status: { type: String, required: true },
    transactionRef: { type: String, required: true },
    eligibleAt: { type: String, required: true },
    createdAt: { type: String, required: true },
  },
  { versionKey: false },
);

const WalletSchema = new Schema(
  {
    userId: { type: String, required: true, unique: true, index: true },
    customerFundedPaise: { type: Number, default: 0 },
    referralRewardCreditPaise: { type: Number, default: 0 },
    lockedCommissionPaise: { type: Number, default: 0 },
    withdrawableCommissionPaise: { type: Number, default: 0 },
    vendorEarningsPaise: { type: Number, default: 0 },
    pendingSettlementsPaise: { type: Number, default: 0 },
    updatedAt: { type: String, required: true },
  },
  { versionKey: false },
);

const WalletTransactionSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    userId: { type: String, required: true, index: true },
    bucket: { type: String, required: true },
    type: { type: String, required: true },
    amountPaise: { type: Number, required: true },
    description: { type: String, required: true },
    referenceId: { type: String, required: true },
    status: { type: String, required: true },
    createdAt: { type: String, required: true },
  },
  { versionKey: false },
);

const WithdrawalSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    userId: { type: String, required: true, index: true },
    userName: { type: String, required: true },
    sourceBucket: { type: String, required: true },
    amountPaise: { type: Number, required: true },
    bankDetails: { type: Schema.Types.Mixed, required: true },
    status: { type: String, default: "pending" },
    transactionRef: { type: String, default: null },
    adminNote: { type: String, default: null },
    requestedAt: { type: String, required: true },
    processedAt: { type: String, default: null },
  },
  { versionKey: false },
);

const SettlementSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    vendorId: { type: String, required: true, index: true },
    orderId: { type: String, required: true },
    orderNumber: { type: String, required: true },
    grossAmountPaise: { type: Number, required: true },
    platformFeePaise: { type: Number, required: true },
    netAmountPaise: { type: Number, required: true },
    status: { type: String, required: true },
    referenceId: { type: String },
    settledAt: { type: String },
    createdAt: { type: String, required: true },
  },
  { versionKey: false },
);

const ContestSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    title: { type: String, required: true },
    contestType: { type: String, required: true },
    prizeDescription: { type: String, required: true },
    prizeAmountPaise: { type: Number, required: true },
    eligibilityRule: { type: String, required: true },
    contestDate: { type: String, required: true },
    status: { type: String, default: "active" },
    participantsCount: { type: Number, default: 0 },
    winnerUserId: { type: String, default: null },
    winnerName: { type: String, default: null },
    prizeDistributionStatus: { type: String, default: "pending" },
  },
  { versionKey: false },
);

const PromoBannerSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    eyebrow: { type: String, required: true },
    title: { type: String, required: true },
    subtitle: { type: String, required: true },
    ctaLabel: { type: String, required: true },
    ctaHref: { type: String, required: true },
    imageUrl: { type: String, required: true },
    isActive: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 1 },
  },
  { versionKey: false },
);

const AdBannerSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    badge: { type: String, required: true },
    title: { type: String, required: true },
    description: { type: String, required: true },
    ctaLabel: { type: String, required: true },
    ctaHref: { type: String, required: true },
    imageUrl: { type: String, default: "" },
    theme: { type: String, enum: ["navy", "crimson", "royal", "ink"], default: "navy" },
    isActive: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 1 },
  },
  { versionKey: false },
);

export const UserModel = createModel("User", UserSchema);
export const RefreshTokenModel = createModel("RefreshToken", RefreshTokenSchema);
export const AddressModel = createModel("Address", AddressSchema);
export const CategoryModel = createModel("Category", CategorySchema);
export const BrandModel = createModel("Brand", BrandSchema);
export const VendorModel = createModel("Vendor", VendorSchema);
export const ProductModel = createModel("Product", ProductSchema);
export const CartModel = createModel("Cart", CartSchema);
export const OrderModel = createModel("Order", OrderSchema);
export const MembershipPlanModel = createModel("MembershipPlan", MembershipPlanSchema);
export const SubscriptionModel = createModel("Subscription", SubscriptionSchema);
export const ReferralModel = createModel("Referral", ReferralSchema);
export const CommissionConfigModel = createModel("CommissionConfig", CommissionConfigSchema);
export const CommissionRecordModel = createModel("CommissionRecord", CommissionRecordSchema);
export const WalletModel = createModel("Wallet", WalletSchema);
export const WalletTransactionModel = createModel("WalletTransaction", WalletTransactionSchema);
export const WithdrawalModel = createModel("Withdrawal", WithdrawalSchema);
export const SettlementModel = createModel("Settlement", SettlementSchema);
export const ContestModel = createModel("Contest", ContestSchema);
export const NotificationModel = createModel("Notification", NotificationSchema);
export const ProductSettingsModel = createModel("ProductSettings", ProductSettingsSchema);
export const AttributeSetModel = createModel("AttributeSet", AttributeSetSchema);
export const ProductApprovalHistoryModel = createModel(
  "ProductApprovalHistory",
  ProductApprovalHistorySchema,
);
export const PromoBannerModel = createModel("PromoBanner", PromoBannerSchema);
export const AdBannerModel = createModel("AdBanner", AdBannerSchema);
