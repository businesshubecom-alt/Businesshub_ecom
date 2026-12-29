import { apiGet, apiPut, isMockApiMode } from "@/lib/api";
import type { ApiResponse, CommissionRecord, CommissionRule } from "@/types";
import { getMockDb, saveMockDb } from "./mocks/store";

export const commissionService = {
  async getConfig(): Promise<CommissionRule> {
    if (isMockApiMode()) {
      return getMockDb().commissionRule;
    }
    const res = await apiGet<ApiResponse<CommissionRule>>("/commissions/config");
    return res.data;
  },

  async updateConfig(input: Omit<CommissionRule, "totalPercent" | "updatedAt">): Promise<CommissionRule> {
    if (isMockApiMode()) {
      const db = getMockDb();
      const totalPercent = input.level1Percent + input.level2Percent + input.level3Percent;
      db.commissionRule = {
        ...input,
        totalPercent,
        updatedAt: new Date().toISOString(),
      };
      saveMockDb(db);
      return db.commissionRule;
    }
    const res = await apiPut<ApiResponse<CommissionRule>>("/commissions/config", input);
    return res.data;
  },

  async listRecords(): Promise<CommissionRecord[]> {
    if (isMockApiMode()) {
      return getMockDb().commissions;
    }
    const res = await apiGet<ApiResponse<CommissionRecord[]>>("/commissions");
    return res.data;
  },
};
