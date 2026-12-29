import { apiGet, apiPatch, apiPost, isMockApiMode } from "@/lib/api";
import type { AccountStatus, ApiResponse, User, UserRole } from "@/types";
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
  role?: "customer" | "vendor";
  referralCode?: string;
}

  export interface ResetPasswordPayload {
    email: string;
    phone: string;
    newPassword: string;
  }

  function normalizeUser(raw: User | null): User | null {
    if (!raw) return null;
    const id = raw.id || raw._id || "";
    return {
      ...raw,
      id,
      avatarUrl: raw.avatarUrl ?? raw.profileImage ?? null,
      roles: raw.roles?.length ? raw.roles : [raw.role],
      status: raw.status ?? (raw.isBlocked ? "suspended" : raw.isActive === false ? "inactive" : "active"),
      referralCode: raw.referralCode ?? "",
      membershipActive: Boolean(raw.membershipActive),
    };
  }

  export const authService = {
    async me(): Promise<User | null> {
      if (isMockApiMode()) {
        return getMockCurrentUser();
      }
      try {
        const res = await apiGet<ApiResponse<User | null>>("/auth/me");
        return normalizeUser(res.data);
      } catch {
        return null;
      }
    },

    async login(payload: LoginPayload): Promise<User> {
      if (isMockApiMode()) {
        const db = getMockDb();
        const found = db.users.find((u) => u.email.toLowerCase() === payload.email.trim().toLowerCase());
        if (!found) throw new Error("Invalid email or password");
        setMockCurrentUserByRole(found.role);
        return found;
      }
      const res = await apiPost<ApiResponse<User>, LoginPayload>("/auth/login", payload);
      const user = normalizeUser(res.data);
      if (!user) throw new Error("Authentication failed");
      return user;
    },

  async register(payload: RegisterPayload): Promise < User > {
        if(isMockApiMode()) {
        const db = getMockDb();
        const role: UserRole = payload.role === "vendor" ? "vendor" : "customer";
        const created: User = {
          id: `user-${crypto.randomUUID().slice(0, 8)}`,
          fullName: payload.fullName.trim(),
          email: payload.email.trim().toLowerCase(),
          phone: payload.phone.trim(),
          avatarUrl: null,
          role,
          roles: role === "vendor" ? ["customer", "vendor"] : ["customer"],
          status: "active",
          referralCode: `BZH-${payload.fullName.slice(0, 4).toUpperCase()}50`,
          referredByCode: payload.referralCode || null,
          membershipActive: false,
          createdAt: new Date().toISOString(),
        };
        db.users.push(created);
        saveMockDb(db);
        setMockCurrentUserByRole(role);
        return created;
      }
      const res = await apiPost<ApiResponse<User>, RegisterPayload>("/auth/register", payload);
      const user = normalizeUser(res.data);
      if (!user) throw new Error("Registration failed");
      return user;
    },

  async resetPassword(payload: ResetPasswordPayload): Promise < { message: string } > {
        const res = await apiPost<ApiResponse<{ message: string }>, ResetPasswordPayload>(
          "/auth/forgot-password",
          payload,
        );
        return res.data;
      },

        async refresh(): Promise < User > {
          const res = await apiPost<ApiResponse<User>>("/auth/refresh");
          const user = normalizeUser(res.data);
          if(!user) throw new Error("Session refresh failed");
          return user;
        },

          async logout(): Promise < void> {
            if(isMockApiMode()) {
        setMockCurrentUserByRole(null);
        return;
      }
      await apiPost("/auth/logout");
    },

    async listUsersAdmin(): Promise<User[]> {
      if (isMockApiMode()) return getMockDb().users;
      const res = await apiGet<ApiResponse<User[]>>("/admin/users");
      return res.data.map((u) => normalizeUser(u)!).filter(Boolean);
    },

    async updateUserStatusAdmin(
      id: string,
      patch: { status?: AccountStatus; isActive?: boolean; isBlocked?: boolean; role?: UserRole },
    ): Promise<User> {
      if (isMockApiMode()) {
        const db = getMockDb();
        const idx = db.users.findIndex((u) => u.id === id);
        if (idx === -1) throw new Error("User not found");
        db.users[idx] = { ...db.users[idx]!, ...patch };
        saveMockDb(db);
        return db.users[idx]!;
      }
      const res = await apiPatch<ApiResponse<User>, typeof patch>(`/admin/users/${id}`, patch);
      const user = normalizeUser(res.data);
      if (!user) throw new Error("Failed to update user");
      return user;
    },
  };
