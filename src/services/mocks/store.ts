import type {
  Address,
  AdvertisementBanner,
  Brand,
  CartItem,
  Category,
  CommissionRecord,
  CommissionRule,
  DailyContest,
  MasterOrder,
  MasterProduct,
  MembershipPlan,
  MembershipSubscription,
  PromoBanner,
  ReferralNode,
  User,
  UserRole,
  Vendor,
  VendorSettlement,
  WalletBalances,
  WalletTransaction,
  WithdrawalRequest,
} from "@/types";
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
} from "./db";

export interface MockDbState {
  currentUserId: string | null;
  users: User[];
  addresses: Address[];
  categories: Category[];
  brands: Brand[];
  vendors: Vendor[];
  products: MasterProduct[];
  cart: CartItem[];
  wishlistIds: string[];
  orders: MasterOrder[];
  plans: MembershipPlan[];
  subscriptions: MembershipSubscription[];
  referrals: ReferralNode[];
  commissionRule: CommissionRule;
  commissions: CommissionRecord[];
  walletBalances: Record<string, WalletBalances>;
  walletTransactions: WalletTransaction[];
  withdrawals: WithdrawalRequest[];
  settlements: VendorSettlement[];
  contests: DailyContest[];
  promoBanners: PromoBanner[];
  adBanners: AdvertisementBanner[];
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

const STORAGE_KEY = "bznesshub_mock_db_v1";

function createInitialState(): MockDbState {
  return {
    currentUserId: null,
    users: clone(mockUsers),
    addresses: clone(mockAddresses),
    categories: clone(mockCategories),
    brands: clone(mockBrands),
    vendors: clone(mockVendors),
    products: clone(mockProducts),
    cart: clone(mockCartItems),
    wishlistIds: ["prod-1", "prod-3"],
    orders: clone(mockOrders),
    plans: clone(mockMembershipPlans),
    subscriptions: clone(mockSubscriptions),
    referrals: clone(mockReferralNodes),
    commissionRule: clone(mockCommissionRule),
    commissions: clone(mockCommissions),
    walletBalances: {
      "user-cust-1": clone(mockWalletBalances),
      "user-vendor-1": { ...clone(mockWalletBalances), userId: "user-vendor-1" },
      "user-admin-1": { ...clone(mockWalletBalances), userId: "user-admin-1" },
    },
    walletTransactions: clone(mockWalletTransactions),
    withdrawals: clone(mockWithdrawals),
    settlements: clone(mockVendorSettlements),
    contests: clone(mockContests),
    promoBanners: clone(mockPromoBanners),
    adBanners: clone(mockAdBanners),
  };
}

let memoryState: MockDbState | null = null;

export function getMockDb(): MockDbState {
  if (typeof window !== "undefined") {
    try {
      const raw = window.sessionStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as MockDbState;
        if (!Array.isArray(parsed.promoBanners)) parsed.promoBanners = clone(mockPromoBanners);
        if (!Array.isArray(parsed.adBanners)) parsed.adBanners = clone(mockAdBanners);
        return parsed;
      }
    } catch {
      // fall through to initial state
    }
  }
  if (!memoryState) {
    memoryState = createInitialState();
  }
  return memoryState;
}

export function saveMockDb(state: MockDbState): MockDbState {
  memoryState = state;
  if (typeof window !== "undefined") {
    try {
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }
  return state;
}

export function getMockCurrentUser(): User | null {
  const db = getMockDb();
  if (!db.currentUserId) return null;
  return db.users.find((u) => u.id === db.currentUserId) ?? null;
}

export function setMockCurrentUserByRole(role: UserRole | null): User | null {
  const db = getMockDb();
  if (!role) {
    db.currentUserId = null;
    saveMockDb(db);
    return null;
  }
  const user = db.users.find((u) => u.role === role) ?? db.users[0] ?? null;
  db.currentUserId = user?.id ?? null;
  saveMockDb(db);
  return user;
}
