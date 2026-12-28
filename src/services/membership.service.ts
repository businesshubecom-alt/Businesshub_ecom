import { apiGet, apiPatch, apiPost, isMockApiMode } from "@/lib/api";
import type { ApiResponse, MembershipPlan, MembershipSubscription } from "@/types";
import { getMockCurrentUser, getMockDb, saveMockDb } from "./mocks/store";

export const membershipService = {
  async listPlans(): Promise<MembershipPlan[]> {
    if (isMockApiMode()) {
      return getMockDb().plans;
    }
    const res = await apiGet<ApiResponse<MembershipPlan[]>>("/memberships/plans");
    return res.data;
  },

  async createPlan(input: Omit<MembershipPlan, "id">): Promise<MembershipPlan> {
    if (isMockApiMode()) {
      const db = getMockDb();
      const plan: MembershipPlan = { ...input, id: `plan-${crypto.randomUUID().slice(0, 6)}` };
      db.plans.push(plan);
      saveMockDb(db);
      return plan;
    }
    const res = await apiPost<ApiResponse<MembershipPlan>>("/memberships/plans", input);
    return res.data;
  },

  async togglePlanStatus(planId: string, isActive: boolean): Promise<MembershipPlan> {
    if (isMockApiMode()) {
      const db = getMockDb();
      let updated: MembershipPlan | null = null;
      db.plans = db.plans.map((p) => {
        if (p.id !== planId) return p;
        updated = { ...p, isActive };
        return updated;
      });
      saveMockDb(db);
      if (!updated) throw new Error("Plan not found");
      return updated;
    }
    const res = await apiPatch<ApiResponse<MembershipPlan>>(`/memberships/plans/${planId}`, { isActive });
    return res.data;
  },

  async getMySubscription(): Promise<MembershipSubscription | null> {
    if (isMockApiMode()) {
      const db = getMockDb();
      const user = getMockCurrentUser();
      if (!user) return null;
      return db.subscriptions.find((s) => s.userId === user.id || s.userId === "user-cust-1") ?? null;
    }
    const res = await apiGet<ApiResponse<MembershipSubscription | null>>("/memberships/my");
    return res.data;
  },

  async initiatePurchase(planId: string): Promise<{ subscription: MembershipSubscription; requiresPaymentVerification: boolean }> {
    if (isMockApiMode()) {
      const db = getMockDb();
      const user = getMockCurrentUser();
      const plan = db.plans.find((p) => p.id === planId);
      if (!user || !plan) throw new Error("User or plan not found");
      const now = new Date();
      const expires = new Date(now.getTime() + plan.durationDays * 86400000);
      const subscription: MembershipSubscription = {
        id: `sub-${crypto.randomUUID().slice(0, 6)}`,
        userId: user.id,
        planId: plan.id,
        planName: plan.name,
        status: "pending_payment",
        startsAt: now.toISOString(),
        expiresAt: expires.toISOString(),
        autoRenew: true,
      };
      db.subscriptions = [subscription, ...db.subscriptions.filter((s) => s.userId !== user.id)];
      saveMockDb(db);
      return { subscription, requiresPaymentVerification: true };
    }
    const res = await apiPost<ApiResponse<{ subscription: MembershipSubscription; requiresPaymentVerification: boolean }>>(
      "/memberships/purchase",
      { planId },
    );
    return res.data;
  },
};
