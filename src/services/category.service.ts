import { apiDelete, apiGet, apiPatch, apiPost, isMockApiMode } from "@/lib/api";
import type {
  ApiResponse,
  Brand,
  Category,
  CategoryAttribute,
  MasterProduct,
  PaginatedResponse,
  Subcategory,
} from "@/types";
import { getMockDb, saveMockDb } from "./mocks/store";

export interface CategoryPayload {
  name: string;
  slug?: string;
  parentCategory?: string | null;
  image?: string;
  description?: string;
  attributes?: CategoryAttribute[];
  isActive?: boolean;
  displayOrder?: number;
}

export interface CategoryListParams {
  includeInactive?: boolean;
  withCounts?: boolean;
  parentId?: string;
  rootOnly?: boolean;
}

export const categoryService = {
  async listCategories(params?: CategoryListParams): Promise<Category[]> {
    if (isMockApiMode()) {
      const cats = getMockDb().categories;
      return params?.includeInactive ? cats : cats.filter((c) => c.isActive !== false);
    }
    const res = await apiGet<ApiResponse<Category[]>>("/categories", { params });
    return res.data;
  },

  async getCategoryById(id: string): Promise<Category> {
    const res = await apiGet<ApiResponse<Category>>(`/categories/${id}`);
    return res.data;
  },

  async getSubcategories(parentId: string, includeInactive = false): Promise<Subcategory[]> {
    const res = await apiGet<ApiResponse<Subcategory[]>>(`/categories/${parentId}/subcategories`, {
      params: includeInactive ? { includeInactive: "true" } : undefined,
    });
    return res.data;
  },

  async getAttributes(categoryId: string): Promise<CategoryAttribute[]> {
    const res = await apiGet<ApiResponse<CategoryAttribute[]>>(`/categories/${categoryId}/attributes`);
    return res.data;
  },

  async getCategoryProducts(
    categoryId: string,
    params?: { subcategory?: string; sort?: string; page?: number; limit?: number },
  ): Promise<PaginatedResponse<MasterProduct>> {
    const res = await apiGet<ApiResponse<PaginatedResponse<MasterProduct>>>(
      `/categories/${categoryId}/products`,
      { params },
    );
    return res.data;
  },

  async createCategory(payload: CategoryPayload | string): Promise<Category> {
    const data: CategoryPayload = typeof payload === "string" ? { name: payload } : payload;
    if (isMockApiMode()) {
      const db = getMockDb();
      const cat: Category = {
        id: `cat-${crypto.randomUUID().slice(0, 6)}`,
        name: data.name.trim(),
        slug: data.slug?.trim() || data.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        parentCategory: data.parentCategory ?? null,
        image: data.image ?? "",
        imageUrl: data.image ?? "",
        description: data.description ?? "",
        attributes: data.attributes ?? [],
        isActive: data.isActive ?? true,
        displayOrder: data.displayOrder ?? 0,
        subcategories: [],
      };
      db.categories.push(cat);
      saveMockDb(db);
      return cat;
    }
    const res = await apiPost<ApiResponse<Category>, CategoryPayload>("/categories", data);
    return res.data;
  },

  async updateCategory(id: string, payload: Partial<CategoryPayload>): Promise<Category> {
    const res = await apiPatch<ApiResponse<Category>, Partial<CategoryPayload>>(`/categories/${id}`, payload);
    return res.data;
  },

  async toggleCategoryStatus(id: string, isActive: boolean): Promise<Category> {
    const res = await apiPatch<ApiResponse<Category>, { isActive: boolean }>(`/categories/${id}`, { isActive });
    return res.data;
  },

  async deleteCategory(id: string, reassignTo?: string): Promise<{ deleted: boolean; reassignedProducts: number }> {
    const res = await apiDelete<ApiResponse<{ deleted: boolean; reassignedProducts: number }>>(
      `/categories/${id}`,
      reassignTo ? { params: { reassignTo } } : undefined,
    );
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
