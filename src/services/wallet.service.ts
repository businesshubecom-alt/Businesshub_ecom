import { apiGet, apiPost, isMockApiMode } from "@/lib/api";
import type { ApiResponse, WalletBalances, WalletBucketKey, WalletTransaction } from "@/types";
import { getMockCurrentUser, getMockDb, saveMockDb } from "./mocks/store";

export const walletService = {
  async getMyWallet(): Promise<{ balances: WalletBalances; transactions: WalletTransaction[] }> {
    if (isMockApiMode()) {
      const db = getMockDb();
      const user = getMockCurrentUser();
      const userId = user?.id ?? "user-cust-1";
      const balances = db.walletBalances[userId] ?? db.walletBalances["user-cust-1"]!;
      const transactions = db.walletTransactions.filter((t) => t.userId === userId || t.userId === "user-cust-1");
      return { balances, transactions };
    }
    const res = await apiGet<ApiResponse<{ balances: WalletBalances; transactions: WalletTransaction[] }>>("/wallet/my");
    return res.data;
  },

  async initiateAddMoney(amountPaise: number): Promise<{ status: "mock_pending" | "requires_gateway"; message: string }> {
    if (isMockApiMode()) {
      return {
        status: "mock_pending",
        message: `Top-up session for ₹${(amountPaise / 100).toFixed(0)} prepared. Live Razorpay/Cashfree verification is required to credit Customer-Funded Wallet.`,
      };
    }
    const res = await apiPost<ApiResponse<{ status: "mock_pending" | "requires_gateway"; message: string }>>(
      "/wallet/add-money",
      { amountPaise },
    );
    return res.data;
  },

  async listAllWalletsAdmin(): Promise<WalletBalances[]> {
    if (isMockApiMode()) {
      return Object.values(getMockDb().walletBalances);
    }
    const res = await apiGet<ApiResponse<WalletBalances[]>>("/admin/wallets");
    return res.data;
  },

  async adjustWalletAdmin(input: {
    userId: string;
    bucket: WalletBucketKey;
    deltaPaise: number;
    reason: string;
  }): Promise<WalletBalances> {
    if (isMockApiMode()) {
      const db = getMockDb();
      const current = db.walletBalances[input.userId];
      if (!current) throw new Error("Wallet not found");
      const keyMap: Record<WalletBucketKey, keyof WalletBalances> = {
        customerFunded: "customerFundedPaise",
        referralReward: "referralRewardCreditPaise",
        lockedCommission: "lockedCommissionPaise",
        withdrawableCommission: "withdrawableCommissionPaise",
        vendorEarnings: "vendorEarningsPaise",
        pendingSettlements: "pendingSettlementsPaise",
      };
      const field = keyMap[input.bucket];
      const nextVal = Math.max(0, (current[field] as number) + input.deltaPaise);
      const updated = { ...current, [field]: nextVal, updatedAt: new Date().toISOString() };
      db.walletBalances[input.userId] = updated;
      db.walletTransactions.unshift({
        id: `wtx-${crypto.randomUUID().slice(0, 8)}`,
        userId: input.userId,
        bucket: input.bucket,
        type: "adjustment",
        amountPaise: Math.abs(input.deltaPaise),
        description: `Admin adjustment (${input.deltaPaise >= 0 ? "+" : "-"}): ${input.reason}`,
        referenceId: `ADJ-${Date.now().toString().slice(-6)}`,
        status: "completed",
        createdAt: new Date().toISOString(),
      });
      saveMockDb(db);
      return updated;
    }
    const res = await apiPost<ApiResponse<WalletBalances>>("/admin/wallets/adjust", input);
    return res.data;
  },
};
