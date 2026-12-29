import { connectToDatabase } from "./mongodb";
import { hashPassword } from "./server-auth";
import {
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
  mockReferralNodes,
  mockSubscriptions,
  mockUsers,
  mockVendors,
  mockVendorSettlements,
  mockWalletBalances,
  mockWalletTransactions,
  mockWithdrawals,
} from "@/services/mocks/db";

let seedPromise: Promise<void> | null = null;

async function runSeed() {
  await connectToDatabase();
  const existingCategories = await CategoryModel.countDocuments();
  if (existingCategories > 0) return;

  const defaultHash = hashPassword("Password@123");

  await CategoryModel.insertMany(mockCategories);
  await BrandModel.insertMany(mockBrands);
  await UserModel.insertMany(
    mockUsers.map((u) => ({
      ...u,
      passwordHash: defaultHash,
      wishlistIds: u.id === "user-cust-1" ? ["prod-1", "prod-3"] : [],
    })),
  );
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
  await WalletModel.insertMany([
    mockWalletBalances,
    { ...mockWalletBalances, userId: "user-vendor-1" },
    { ...mockWalletBalances, userId: "user-admin-1" },
  ]);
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
