import { apiGet, isMockApiMode } from "@/lib/api";
import type { ApiResponse, ReferralNode } from "@/types";
import { getMockCurrentUser, getMockDb } from "./mocks/store";

export interface ReferralDashboardData {
  referralCode: string;
  referralLink: string;
  totalReferrals: number;
  eligibleReferrals: number;
  restrictedCreditBalancePaise: number;
  genealogy: ReferralNode[];
}

export const referralService = {
  async getMyReferrals(): Promise<ReferralDashboardData> {
    if (isMockApiMode()) {
      const db = getMockDb();
      const user = getMockCurrentUser();
      const code = user?.referralCode ?? "BZH-AARAV50";
      const genealogy = db.referrals;
      const wallet = user ? db.walletBalances[user.id] : undefined;
      return {
        referralCode: code,
        referralLink:
          typeof window !== "undefined"
            ? `${window.location.origin}/register?ref=${code}`
            : `https://bznesshub.com/register?ref=${code}`,
        totalReferrals: genealogy.length,
        eligibleReferrals: genealogy.filter((r) => r.eligibleForReward).length,
        restrictedCreditBalancePaise: wallet?.referralRewardCreditPaise ?? 10000,
        genealogy,
      };
    }
    const res = await apiGet<ApiResponse<ReferralDashboardData>>("/referrals/my");
    return res.data;
  },

  async listAllAdmin(): Promise<ReferralNode[]> {
    if (isMockApiMode()) {
      return getMockDb().referrals;
    }
    const res = await apiGet<ApiResponse<ReferralNode[]>>("/admin/referrals");
    return res.data;
  },
};
