import { apiGet, apiPatch, apiPost, isMockApiMode } from "@/lib/api";
import type { ApiResponse, VendorBankDetails, WithdrawalRequest } from "@/types";
import { getMockCurrentUser, getMockDb, saveMockDb } from "./mocks/store";

export const withdrawalService = {
  async listMyWithdrawals(): Promise<WithdrawalRequest[]> {
    if (isMockApiMode()) {
      const db = getMockDb();
      const user = getMockCurrentUser();
      if (!user) return [];
      return db.withdrawals.filter((w) => w.userId === user.id || w.userId === "user-cust-1");
    }
    const res = await apiGet<ApiResponse<WithdrawalRequest[]>>("/withdrawals/my");
    return res.data;
  },

  async requestWithdrawal(input: {
    sourceBucket: "withdrawableCommission" | "vendorEarnings";
    amountPaise: number;
    bankDetails: VendorBankDetails;
  }): Promise<WithdrawalRequest> {
    if (isMockApiMode()) {
      const db = getMockDb();
      const user = getMockCurrentUser();
      if (!user) throw new Error("Please sign in");
      const wallet = db.walletBalances[user.id] ?? db.walletBalances["user-cust-1"]!;
      const available =
        input.sourceBucket === "withdrawableCommission"
          ? wallet.withdrawableCommissionPaise
          : wallet.vendorEarningsPaise;
      if (input.amountPaise > available) {
        throw new Error("Requested amount exceeds available balance in selected bucket.");
      }
      const req: WithdrawalRequest = {
        id: `wd-${crypto.randomUUID().slice(0, 6)}`,
        userId: user.id,
        userName: user.fullName,
        sourceBucket: input.sourceBucket,
        amountPaise: input.amountPaise,
        bankDetails: input.bankDetails,
        status: "pending",
        requestedAt: new Date().toISOString(),
      };
      db.withdrawals.unshift(req);
      saveMockDb(db);
      return req;
    }
    const res = await apiPost<ApiResponse<WithdrawalRequest>>("/withdrawals", input);
    return res.data;
  },

  async listAllAdmin(): Promise<WithdrawalRequest[]> {
    if (isMockApiMode()) {
      return getMockDb().withdrawals;
    }
    const res = await apiGet<ApiResponse<WithdrawalRequest[]>>("/admin/withdrawals");
    return res.data;
  },

  async processWithdrawalAdmin(
    id: string,
    patch: { status: "approved" | "rejected" | "paid"; transactionRef?: string; adminNote?: string },
  ): Promise<WithdrawalRequest> {
    if (isMockApiMode()) {
      const db = getMockDb();
      let updated: WithdrawalRequest | null = null;
      db.withdrawals = db.withdrawals.map((w) => {
        if (w.id !== id) return w;
        updated = { ...w, ...patch, processedAt: new Date().toISOString() };
        return updated;
      });
      saveMockDb(db);
      if (!updated) throw new Error("Withdrawal request not found");
      return updated;
    }
    const res = await apiPatch<ApiResponse<WithdrawalRequest>>(`/admin/withdrawals/${id}`, patch);
    return res.data;
  },
};
