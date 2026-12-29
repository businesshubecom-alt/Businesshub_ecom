import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

describe("Bzness Hub App Router structure", () => {
  it("includes Customer, Vendor, Admin, and Auth pages", () => {
    const appDir = path.resolve(process.cwd(), "src/app");
    const requiredPages = [
      "(customer)/page.tsx",
      "(customer)/products/page.tsx",
      "(customer)/product/[id]/page.tsx",
      "(customer)/cart/page.tsx",
      "(customer)/checkout/page.tsx",
      "(customer)/customer/dashboard/page.tsx",
      "(customer)/account/page.tsx",
      "(customer)/account/orders/page.tsx",
      "(customer)/account/membership/page.tsx",
      "(customer)/account/referrals/page.tsx",
      "(customer)/account/wallet/page.tsx",
      "login/page.tsx",
      "register/page.tsx",
      "forgot-password/page.tsx",
      "vendor/page.tsx",
      "vendor/dashboard/page.tsx",
      "vendor/products/page.tsx",
      "vendor/orders/page.tsx",
      "vendor/earnings/page.tsx",
      "vendor/kyc/page.tsx",
      "admin/page.tsx",
      "admin/dashboard/page.tsx",
      "admin/users/page.tsx",
      "admin/vendors/page.tsx",
      "admin/products/page.tsx",
      "admin/commissions/page.tsx",
      "admin/wallets/page.tsx",
      "admin/withdrawals/page.tsx",
      "admin/contests/page.tsx",
    ];
    for (const rel of requiredPages) {
      expect(fs.existsSync(path.join(appDir, rel)), `Missing ${rel}`).toBe(true);
    }
  });

  it("includes all 14 modular API services", () => {
    const servicesDir = path.resolve(process.cwd(), "src/services");
    const expectedServices = [
      "auth.service.ts",
      "user.service.ts",
      "product.service.ts",
      "vendor.service.ts",
      "category.service.ts",
      "cart.service.ts",
      "order.service.ts",
      "payment.service.ts",
      "membership.service.ts",
      "referral.service.ts",
      "wallet.service.ts",
      "commission.service.ts",
      "withdrawal.service.ts",
      "admin.service.ts",
    ];
    for (const file of expectedServices) {
      expect(fs.existsSync(path.join(servicesDir, file)), `Missing ${file}`).toBe(true);
    }
  });
});
