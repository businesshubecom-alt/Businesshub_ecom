export type UserRole = "customer" | "vendor" | "admin";

export type AccountStatus = "active" | "inactive" | "suspended";

export interface User {
  id: string;
  _id?: string;
  fullName: string;
  email: string;
  phone: string;
  avatarUrl: string | null;
  profileImage?: string | null;
  role: UserRole;
  roles: UserRole[];
  status: AccountStatus;
  isActive?: boolean;
  isBlocked?: boolean;
  referralCode: string;
  referredByCode?: string | null;
  membershipActive: boolean;
  membershipPlanId?: string | null;
  membershipExpiresAt?: string | null;
  createdAt: string;
}

export interface Address {
  id: string;
  userId: string;
  fullName: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pincode: string;
  isDefault: boolean;
}

export type CategoryAttributeType =
  | "text"
  | "number"
  | "select"
  | "boolean"
  | "checkbox"
  | "radio"
  | "date"
  | "multiselect";

export interface CategoryAttribute {
  name: string;
  label: string;
  type: CategoryAttributeType;
  required: boolean;
  options?: string[];
  unit?: string;
  placeholder?: string;
  attributeSet?: string;
}

export interface TaxClassOption {
  code: string;
  label: string;
  gstPercent: number;
}

export interface ReturnPolicyOption {
  code: string;
  label: string;
  days: number;
  refundEligible: boolean;
}

export interface HsnCodeOption {
  code: string;
  description: string;
  defaultGstPercent: number;
}

export interface ProductSettings {
  key: string;
  taxClasses: TaxClassOption[];
  defaultCommissionPercent: number;
  tcsPercent: number;
  tdsPercent: number;
  taxMode: "inclusive" | "exclusive";
  returnPolicies: ReturnPolicyOption[];
  hsnCodes: HsnCodeOption[];
  autoApproveProducts: boolean;
  updatedAt?: string;
}

export interface AttributeSet {
  id: string;
  name: string;
  slug: string;
  description?: string;
  categoryIds: string[];
  isActive: boolean;
  createdAt?: string;
}

export interface ProductImageAsset {
  id: string;
  url: string;
  publicId: string;
  sortOrder: number;
  isFeatured: boolean;
}

export interface ProductVideoAsset {
  url: string;
  publicId?: string;
}

export interface ProductPricingBreakdown {
  mrpPaise: number;
  sellingPricePaise: number;
  discountPaise?: number;
  discountPercent: number;
  finalPricePaise: number;
  taxMode: "inclusive" | "exclusive";
}

export interface ProductTaxBreakdown {
  taxClass: string;
  gstPercent: number;
  taxableValuePaise?: number;
  gstAmountPaise: number;
  tcsPercent: number;
  tcsAmountPaise: number;
  tdsPercent: number;
  tdsAmountPaise: number;
  hsnCode?: string;
}

export interface ProductCommissionBreakdown {
  ratePercent: number;
  amountPaise: number;
  vendorSettlementPaise: number;
}

export interface ProductInventory {
  quantity: number;
  stockStatus: "in_stock" | "out_of_stock" | "preorder";
  lowStockThreshold: number;
  weightGrams: number;
  purchaseLimitPerCustomer: number;
  warehouse?: string;
}

export interface ProductSeo {
  metaTitle?: string;
  metaKeywords?: string;
  metaDescription?: string;
  canonicalUrl?: string;
}

export interface ProductCustomOption {
  id: string;
  label: string;
  type: "text" | "select" | "checkbox";
  required: boolean;
  options?: string[];
}

export type ProductLifecycleStatus = "draft" | "pending" | "approved" | "rejected" | "inactive";
export type ProductVisibility = "catalog" | "search" | "both" | "hidden";

export interface ProductApprovalHistoryEntry {
  id: string;
  productId: string;
  action: "submitted" | "approved" | "rejected" | "deactivated" | "reactivated" | "updated" | "draft_saved";
  previousStatus?: string;
  nextStatus: string;
  reason?: string | null;
  actorUserId?: string;
  actorRole?: string;
  createdAt: string;
}

export interface Subcategory {
  id: string;
  name: string;
  slug: string;
  parentCategory?: string | null;
  isActive?: boolean;
  productCount?: number;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  parentCategory?: string | null;
  imageUrl?: string;
  image?: string;
  description?: string;
  attributes?: CategoryAttribute[];
  isActive?: boolean;
  displayOrder?: number;
  subcategories: Subcategory[];
  productCount?: number;
  children?: Category[];
  createdAt?: string;
  updatedAt?: string | null;
}

export interface Brand {
  id: string;
  name: string;
  slug: string;
  logoUrl?: string;
}

export interface ProductVariant {
  id: string;
  sku: string;
  label: string;
  attributes: Record<string, string>;
  mrpPaise?: number;
  pricePaise: number;
  stock: number;
  imageUrl?: string;
  imagePublicId?: string;
  isActive?: boolean;
}

export interface VendorOffer {
  id: string;
  productId: string;
  vendorId: string;
  vendorName: string;
  vendorSlug: string;
  vendorRating: number;
  pricePaise: number;
  discountPercent: number;
  stock: number;
  deliveryChargePaise: number;
  estimatedDeliveryDays: string;
  sku: string;
  status: "approved" | "pending" | "rejected";
  isActive: boolean;
}

export interface ProductReview {
  id: string;
  productId: string;
  userId: string;
  reviewerName: string;
  rating: number;
  comment: string;
  status?: "pending" | "approved" | "rejected";
  vendorReply?: string;
  moderatedBy?: string;
  moderatedAt?: string;
  createdAt: string;
}

export interface MasterProduct {
  id: string;
  name: string;
  slug: string;
  sku?: string;
  vendorId?: string;
  isEnabled?: boolean;
  attributeSetId?: string;
  shortDescription?: string;
  fullDescription?: string;
  description: string;
  categoryId: string;
  categoryName: string;
  categorySlug: string;
  subcategoryId?: string;
  subcategoryName?: string;
  brandId: string;
  brandName: string;
  images: string[];
  featuredImage?: { url: string; publicId?: string } | null;
  imageAssets?: ProductImageAsset[];
  video?: ProductVideoAsset | null;
  specifications: Record<string, string>;
  attributes?: Record<string, string | number | boolean | string[]>;
  pricing?: ProductPricingBreakdown;
  tax?: ProductTaxBreakdown;
  commission?: ProductCommissionBreakdown;
  inventory?: ProductInventory;
  visibility?: ProductVisibility;
  countryOfManufacture?: string;
  returnPolicy?: ReturnPolicyOption;
  refundEligible?: boolean;
  regardingPrizeMoney?: boolean;
  relatedProductIds?: string[];
  upSellProductIds?: string[];
  crossSellProductIds?: string[];
  seo?: ProductSeo;
  remarks?: string;
  tags?: string[];
  customOptions?: ProductCustomOption[];
  variants: ProductVariant[];
  offers: VendorOffer[];
  reviews: ProductReview[];
  ratingAvg: number;
  ratingCount: number;
  soldCount: number;
  isFeatured: boolean;
  isTrending: boolean;
  isSpecialList: boolean;
  status?: ProductLifecycleStatus;
  approvalStatus: "approved" | "pending" | "rejected";
  rejectionReason?: string | null;
  createdAt: string;
  updatedAt?: string;
}

export type VendorApprovalStatus =
  | "pending"
  | "pending_kyc"
  | "under_review"
  | "info_requested"
  | "approved"
  | "rejected";

export type VendorKycStatus =
  | "not_submitted"
  | "pending_kyc"
  | "under_review"
  | "approved"
  | "rejected";

export type VendorAccountStatus =
  | "pending_kyc"
  | "under_review"
  | "approved"
  | "rejected"
  | "active"
  | "inactive"
  | "suspended";

export interface VendorKycDocument {
  id: string;
  name: string;
  docType?: string;
  url: string;
  publicId?: string;
  mimeType?: string;
  sizeBytes?: number;
  verified: boolean;
  uploadedAt?: string;
}

export interface VendorApprovalHistoryEntry {
  action: string;
  status: string;
  reason?: string | null;
  adminId?: string | null;
  timestamp: string;
}

export interface VendorNotification {
  id: string;
  userId: string;
  vendorId?: string | null;
  type: "order" | "product" | "kyc" | "settlement" | "admin";
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface VendorBankDetails {
  accountHolderName: string;
  accountNumberMasked: string;
  ifscCode: string;
  bankName: string;
  upiId?: string;
}

export interface Vendor {
  id: string;
  userId: string;
  vendorCode: string;
  storeName: string;
  storeSlug: string;
  businessType?: string;
  storeDescription: string;
  logoUrl: string | null;
  contactEmail: string;
  contactPhone: string;
  address: string;
  city: string;
  approvalStatus: VendorApprovalStatus;
  kycStatus?: VendorKycStatus;
  accountStatus: VendorAccountStatus;
  panNumber?: string | null;
  gstNumber?: string | null;
  kycDocuments: VendorKycDocument[];
  bankDetails?: VendorBankDetails;
  approvalHistory?: VendorApprovalHistoryEntry[];
  approvedAt?: string | null;
  approvedByAdminId?: string | null;
  rejectedAt?: string | null;
  rejectedByAdminId?: string | null;
  ratingAvg: number;
  totalSalesPaise: number;
  totalOrders: number;
  rejectionReason?: string | null;
  createdAt: string;
  updatedAt?: string | null;
}

export interface VendorSettlement {
  id: string;
  vendorId: string;
  orderId: string;
  orderNumber: string;
  grossAmountPaise: number;
  platformFeePaise: number;
  netAmountPaise: number;
  status: "pending" | "settled" | "on_hold";
  referenceId?: string;
  settledAt?: string;
  createdAt: string;
}

export interface CartItem {
  id: string;
  productId: string;
  offerId: string;
  vendorId: string;
  vendorName: string;
  productName: string;
  productImage: string | null;
  variantLabel?: string;
  unitPricePaise: number;
  discountPercent: number;
  deliveryChargePaise: number;
  quantity: number;
  maxStock: number;
}

export type OrderStatus =
  | "placed"
  | "accepted"
  | "packed"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "return_requested"
  | "returned"
  | "refunded";

export type PaymentGateway = "razorpay" | "cashfree" | "wallet" | "cod";

export interface SubOrderItem {
  productId: string;
  offerId: string;
  productName: string;
  productImage: string | null;
  sku: string;
  variantLabel?: string;
  unitPricePaise: number;
  quantity: number;
  lineTotalPaise: number;
}

export interface VendorSubOrder {
  id: string;
  masterOrderId: string;
  subOrderNumber: string;
  vendorId: string;
  vendorName: string;
  status: OrderStatus;
  items: SubOrderItem[];
  subtotalPaise: number;
  deliveryChargePaise: number;
  totalPaise: number;
  carrier?: string | null;
  trackingNumber?: string | null;
  returnReason?: string | null;
  updatedAt: string;
}

export interface MasterOrder {
  id: string;
  orderNumber: string;
  customerId: string;
  customerName: string;
  address: Address;
  subOrders: VendorSubOrder[];
  subtotalPaise: number;
  deliveryTotalPaise: number;
  discountPaise: number;
  referralCreditAppliedPaise: number;
  walletAppliedPaise: number;
  payablePaise: number;
  paymentGateway: PaymentGateway;
  paymentStatus: "pending" | "paid" | "failed" | "refunded" | "mock_pending";
  paymentReference?: string | null;
  status: OrderStatus;
  createdAt: string;
}

export interface MembershipPlan {
  id: string;
  name: string;
  description: string;
  pricePaise: number;
  durationDays: number;
  benefits: string[];
  isPopular?: boolean;
  isActive: boolean;
}

export interface MembershipSubscription {
  id: string;
  userId: string;
  planId: string;
  planName: string;
  status: "active" | "expired" | "pending_payment";
  startsAt: string;
  expiresAt: string;
  autoRenew: boolean;
}

export interface ReferralNode {
  id: string;
  userId: string;
  name: string;
  email: string;
  referralCode: string;
  sponsorCode: string;
  level: 1 | 2 | 3;
  membershipActive: boolean;
  eligibleForReward: boolean;
  rewardPaise: number;
  joinedAt: string;
}

export interface CommissionRule {
  level1Percent: number;
  level2Percent: number;
  level3Percent: number;
  totalPercent: number;
  lockDays: number;
  updatedAt: string;
}

export interface CommissionRecord {
  id: string;
  beneficiaryId: string;
  beneficiaryName: string;
  sourceUserId: string;
  sourceUserName: string;
  level: 1 | 2 | 3;
  ratePercent: number;
  amountPaise: number;
  status: "locked" | "withdrawable" | "paid" | "ineligible";
  transactionRef: string;
  eligibleAt: string;
  createdAt: string;
}

export type WalletBucketKey =
  | "customerFunded"
  | "referralReward"
  | "lockedCommission"
  | "withdrawableCommission"
  | "vendorEarnings"
  | "pendingSettlements";

/**
 * Strictly segregated 6-bucket wallet balances (in paise).
 * Never treat balances across buckets as interchangeable.
 */
export interface WalletBalances {
  userId: string;
  customerFundedPaise: number;
  referralRewardCreditPaise: number; // ₹50 restricted purchase credit
  lockedCommissionPaise: number;
  withdrawableCommissionPaise: number;
  vendorEarningsPaise: number;
  pendingSettlementsPaise: number;
  updatedAt: string;
}

export interface WalletTransaction {
  id: string;
  userId: string;
  bucket: WalletBucketKey;
  type: "credit" | "debit" | "lock" | "unlock" | "adjustment";
  amountPaise: number;
  description: string;
  referenceId: string;
  status: "completed" | "pending" | "failed";
  createdAt: string;
}

export interface WithdrawalRequest {
  id: string;
  userId: string;
  userName: string;
  sourceBucket: "withdrawableCommission" | "vendorEarnings";
  amountPaise: number;
  bankDetails: VendorBankDetails;
  status: "pending" | "approved" | "rejected" | "paid";
  transactionRef?: string | null;
  adminNote?: string | null;
  requestedAt: string;
  processedAt?: string | null;
}

export interface DailyContest {
  id: string;
  title: string;
  contestType: "daily_order_draw" | "top_referrer" | "special_product_buyer";
  prizeDescription: string;
  prizeAmountPaise: number;
  eligibilityRule: string;
  contestDate: string;
  status: "upcoming" | "active" | "completed";
  participantsCount: number;
  winnerUserId?: string | null;
  winnerName?: string | null;
  prizeDistributionStatus: "pending" | "distributed";
}

export type AdBannerTheme = "navy" | "crimson" | "royal" | "ink";

export interface PromoBanner {
  id: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaHref: string;
  imageUrl: string;
  isActive?: boolean;
  sortOrder?: number;
}

export interface AdvertisementBanner {
  id: string;
  badge: string;
  title: string;
  description: string;
  ctaLabel: string;
  ctaHref: string;
  imageUrl: string;
  theme: AdBannerTheme;
  isActive: boolean;
  sortOrder: number;
}

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
