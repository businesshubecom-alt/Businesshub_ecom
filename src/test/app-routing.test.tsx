import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import { canAccessRole, type AppRole } from "@/lib/role-guards";
import { buildSearchQueryString, parseListSearch } from "@/lib/list-search";

describe("App routing", () => {
  it("has Next.js App Router pages for core routes", () => {
    const appDir = path.resolve(process.cwd(), "src/app");
    const expectedPages = [
      "page.tsx",
      "auth/page.tsx",
      "products/page.tsx",
      "category/[slug]/page.tsx",
      "product/[id]/page.tsx",
      "become-seller/page.tsx",
      "demo/page.tsx",
      "(authenticated)/cart/page.tsx",
      "(authenticated)/checkout/page.tsx",
      "(authenticated)/orders/page.tsx",
      "(authenticated)/orders/[id]/page.tsx",
      "(authenticated)/admin/page.tsx",
      "(authenticated)/seller/page.tsx",
    ];
    for (const rel of expectedPages) {
      expect(fs.existsSync(path.join(appDir, rel)), `Missing ${rel}`).toBe(true);
    }
  });

  it("parses and serializes list search parameters", () => {
    const parsed = parseListSearch({ q: "  watch ", min: "100", max: "500", sort: "price_asc" });
    expect(parsed).toEqual({ q: "watch", min: 100, max: 500, sort: "price_asc" });
    expect(buildSearchQueryString(parsed)).toBe("?q=watch&min=100&max=500&sort=price_asc");
  });

  describe("Role access", () => {
    it("allows a seller to access seller routes only", () => {
      expect(canAccessRole(["customer", "seller"] as AppRole[], "seller")).toBe(true);
      expect(canAccessRole(["customer"] as AppRole[], "seller")).toBe(false);
    });

    it("allows only super admins to access admin routes", () => {
      expect(canAccessRole(["super_admin"] as AppRole[], "super_admin")).toBe(true);
      expect(canAccessRole(["seller", "customer"] as AppRole[], "super_admin")).toBe(false);
    });
  });
});
