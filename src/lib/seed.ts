import { connectToDatabase } from "./mongodb";
import { hashPassword } from "./server-auth";
import {
  AdBannerModel,
  AddressModel,
  BrandModel,
  CartModel,
  CategoryModel,
  CommissionConfigModel,
  CommissionRecordModel,
  ContestModel,
  MembershipPlanModel,
  OrderModel,
  ProductModel,
  PromoBannerModel,
  ReferralModel,
  SettlementModel,
  SubscriptionModel,
  UserModel,
  VendorModel,
  WalletModel,
  WalletTransactionModel,
  WithdrawalModel,
} from "@/models";
import {
  mockAdBanners,
  mockAddresses,
  mockBrands,
  mockCartItems,
  mockCategories,
  mockCommissionRule,
  mockCommissions,
  mockContests,
  mockMembershipPlans,
  mockOrders,
  mockProducts,
  mockPromoBanners,
  mockReferralNodes,
  mockSubscriptions,
  mockUsers,
  mockVendors,
  mockVendorSettlements,
  mockWalletBalances,
  mockWalletTransactions,
  mockWithdrawals,
} from "@/services/mocks/db";

const DEMO_PASSWORDS: Record<string, string> = {
  "customer@bznesshub.com": "Customer@12345",
  "vendor@bznesshub.com": "Vendor@12345",
  "admin@bznesshub.com": "Admin@12345",
};

let seedPromise: Promise<void> | null = null;

async function ensureDemoUsersAndWallets() {
  for (const u of mockUsers) {
    const exists = await UserModel.exists({ $or: [{ id: u.id }, { email: u.email.toLowerCase() }] });
    if (!exists) {
      await UserModel.create({
        ...u,
        email: u.email.toLowerCase(),
        passwordHash: await hashPassword(DEMO_PASSWORDS[u.email] ?? "Password@123"),
        isActive: true,
        isBlocked: false,
        wishlistIds: u.id === "user-cust-1" ? ["prod-1", "prod-3"] : [],
      });
    }

    const walletExists = await WalletModel.exists({ userId: u.id });
    if (!walletExists) {
      await WalletModel.create({
        ...mockWalletBalances,
        userId: u.id,
      });
    }
  }
}

async function ensureBannerSeeds() {
  if ((await PromoBannerModel.countDocuments()) === 0) {
    await PromoBannerModel.insertMany(mockPromoBanners);
  }
  if ((await AdBannerModel.countDocuments()) === 0) {
    await AdBannerModel.insertMany(mockAdBanners);
  }
}

async function runSeed() {
  await connectToDatabase();
  await ensureDemoUsersAndWallets();
  await ensureBannerSeeds();

  const existingCategories = await CategoryModel.countDocuments();
  if (existingCategories > 0) return;

  await CategoryModel.insertMany(mockCategories);
  await BrandModel.insertMany(mockBrands);
  await AddressModel.insertMany(mockAddresses);
  await VendorModel.insertMany(mockVendors);
  await ProductModel.insertMany(mockProducts);
  await CartModel.create({ userId: "user-cust-1", items: mockCartItems });
  await OrderModel.insertMany(mockOrders);
  await MembershipPlanModel.insertMany(mockMembershipPlans);
  await SubscriptionModel.insertMany(mockSubscriptions);
  await ReferralModel.insertMany(mockReferralNodes);
  await CommissionConfigModel.create({ key: "default", ...mockCommissionRule });
  await CommissionRecordModel.insertMany(mockCommissions);
  await WalletTransactionModel.insertMany(mockWalletTransactions);
  await WithdrawalModel.insertMany(mockWithdrawals);
  await SettlementModel.insertMany(mockVendorSettlements);
  await ContestModel.insertMany(mockContests);
}

export async function ensureSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = runSeed().catch((err) => {
      seedPromise = null;
      throw err;
    });
  }
  return seedPromise;
}
