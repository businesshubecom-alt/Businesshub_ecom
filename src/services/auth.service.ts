import { apiGet, apiPost, isMockApiMode } from "@/lib/api";
import type { ApiResponse, User, UserRole } from "@/types";
import { getMockCurrentUser, getMockDb, saveMockDb, setMockCurrentUserByRole } from "./mocks/store";

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  referralCode?: string;
}

export const authService = {
  async me(): Promise<User | null> {
    if (isMockApiMode()) {
      return getMockCurrentUser();
    }
    try {
      const res = await apiGet<ApiResponse<User>>("/auth/me");
      return res.data;
    } catch {
      return null;
    }
  },

  async login(payload: LoginPayload): Promise<User> {
    if (isMockApiMode()) {
      const db = getMockDb();
      const email = payload.email.trim().toLowerCase();
      const found = db.users.find((u) => u.email.toLowerCase() === email);
      if (!found) {
        throw new Error("Account not found. Try customer@bznesshub.com, vendor@bznesshub.com, or admin@bznesshub.com.");
      }
      if (found.status !== "active") {
        throw new Error(`Account is ${found.status}. Contact support.`);
      }
      db.currentUserId = found.id;
      saveMockDb(db);
      return found;
    }
    const res = await apiPost<ApiResponse<User>>("/auth/login", payload);
    return res.data;
  },

  async loginAsRole(role: UserRole): Promise<User> {
    if (isMockApiMode()) {
      const user = setMockCurrentUserByRole(role);
      if (!user) throw new Error("Demo user not available");
      return user;
    }
    return this.login({
      email: `${role}@bznesshub.com`,
      password: "Password@123",
    });
  },

  async register(payload: RegisterPayload): Promise<{ requiresOtp: boolean; email: string }> {
    if (isMockApiMode()) {
      const db = getMockDb();
      const email = payload.email.trim().toLowerCase();
      if (db.users.some((u) => u.email.toLowerCase() === email)) {
        throw new Error("An account with this email already exists.");
      }
      const newUser: User = {
        id: `user-${crypto.randomUUID().slice(0, 8)}`,
        fullName: payload.fullName.trim(),
        email,
        phone: payload.phone.trim(),
        avatarUrl: null,
        role: "customer",
        roles: ["customer"],
        status: "active",
        referralCode: `BZH-${payload.fullName.slice(0, 4).toUpperCase()}${Math.floor(10 + Math.random() * 89)}`,
        referredByCode: payload.referralCode?.trim() || null,
        membershipActive: false,
        createdAt: new Date().toISOString(),
      };
      db.users.unshift(newUser);
      db.walletBalances[newUser.id] = {
        userId: newUser.id,
        customerFundedPaise: 0,
        referralRewardCreditPaise: 0,
        lockedCommissionPaise: 0,
        withdrawableCommissionPaise: 0,
        vendorEarningsPaise: 0,
        pendingSettlementsPaise: 0,
        updatedAt: new Date().toISOString(),
      };
      db.currentUserId = newUser.id;
      saveMockDb(db);
      return { requiresOtp: true, email };
    }
    const res = await apiPost<ApiResponse<{ requiresOtp: boolean; email: string }>>("/auth/register", payload);
    return res.data;
  },

  async verifyOtp(payload: { email: string; otp: string }): Promise<User> {
    if (isMockApiMode()) {
      const db = getMockDb();
      const found = db.users.find((u) => u.email.toLowerCase() === payload.email.toLowerCase());
      if (!found) throw new Error("Account not found for OTP verification.");
      db.currentUserId = found.id;
      saveMockDb(db);
      return found;
    }
    const res = await apiPost<ApiResponse<User>>("/auth/verify-otp", payload);
    return res.data;
  },

  async forgotPassword(email: string): Promise<{ message: string }> {
    if (isMockApiMode()) {
      return { message: `If ${email} exists, an OTP reset link has been queued (mock mode).` };
    }
    return apiPost<{ message: string }>("/auth/forgot-password", { email });
  },

  async logout(): Promise<void> {
    if (isMockApiMode()) {
      setMockCurrentUserByRole(null);
      return;
    }
    await apiPost("/auth/logout");
  },
};
