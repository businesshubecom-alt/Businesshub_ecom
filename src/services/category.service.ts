import { apiGet, apiPost, isMockApiMode } from "@/lib/api";
import type { ApiResponse, Brand, Category } from "@/types";
import { getMockDb, saveMockDb } from "./mocks/store";

export const categoryService = {
  async listCategories(): Promise<Category[]> {
    if (isMockApiMode()) {
      return getMockDb().categories;
    }
    const res = await apiGet<ApiResponse<Category[]>>("/categories");
    return res.data;
  },

  async createCategory(name: string): Promise<Category> {
    if (isMockApiMode()) {
      const db = getMockDb();
      const cat: Category = {
        id: `cat-${crypto.randomUUID().slice(0, 6)}`,
        name: name.trim(),
        slug: name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        subcategories: [],
      };
      db.categories.push(cat);
      saveMockDb(db);
      return cat;
    }
    const res = await apiPost<ApiResponse<Category>>("/categories", { name });
    return res.data;
  },

  async listBrands(): Promise<Brand[]> {
    if (isMockApiMode()) {
      return getMockDb().brands;
    }
    const res = await apiGet<ApiResponse<Brand[]>>("/brands");
    return res.data;
  },

  async createBrand(name: string): Promise<Brand> {
    if (isMockApiMode()) {
      const db = getMockDb();
      const brand: Brand = {
        id: `brand-${crypto.randomUUID().slice(0, 6)}`,
        name: name.trim(),
        slug: name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      };
      db.brands.push(brand);
      saveMockDb(db);
      return brand;
    }
    const res = await apiPost<ApiResponse<Brand>>("/brands", { name });
    return res.data;
  },
};
