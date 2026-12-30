import { apiDelete, apiGet, apiPatch, apiPost, isMockApiMode } from "@/lib/api";
import type {
  ApiResponse,
  AttributeSet,
  MasterProduct,
  PaginatedResponse,
  ProductApprovalHistoryEntry,
  ProductReview,
  ProductSettings,
  VendorOffer,
} from "@/types";
import { getMockCurrentUser, getMockDb, saveMockDb } from "./mocks/store";

export interface ProductQueryParams {
  q?: string;
  category?: string;
  subcategory?: string;
  brand?: string;
  minPrice?: number;
  maxPrice?: number;
  inStockOnly?: boolean;
  sort?: "newest" | "price_asc" | "price_desc" | "rating" | "popular";
  page?: number;
  limit?: number;
}

export const productService = {
  async list(params: ProductQueryParams = {}): Promise<PaginatedResponse<MasterProduct>> {
    if (isMockApiMode()) {
      const db = getMockDb();
      let items = db.products.filter((p) => p.approvalStatus === "approved");
      if (params.category) items = items.filter((p) => p.categorySlug === params.category);
      if (params.subcategory) items = items.filter((p) => p.subcategoryId === params.subcategory || p.subcategoryName?.toLowerCase() === params.subcategory?.toLowerCase());
      if (params.brand) items = items.filter((p) => p.brandId === params.brand || p.brandName.toLowerCase() === params.brand?.toLowerCase());
      if (params.q) {
        const q = params.q.trim().toLowerCase();
        items = items.filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            p.brandName.toLowerCase().includes(q) ||
            p.categoryName.toLowerCase().includes(q),
        );
      }
      if (params.inStockOnly) {
        items = items.filter((p) => p.offers.some((o) => o.isActive && o.status === "approved" && o.stock > 0));
      }
      if (params.minPrice !== undefined) {
        items = items.filter((p) => {
          const minOffer = Math.min(...p.offers.map((o) => o.pricePaise));
          return minOffer >= params.minPrice! * 100;
        });
      }
      if (params.maxPrice !== undefined) {
        items = items.filter((p) => {
          const minOffer = Math.min(...p.offers.map((o) => o.pricePaise));
          return minOffer <= params.maxPrice! * 100;
        });
      }
      const sort = params.sort ?? "newest";
      items = [...items].sort((a, b) => {
        const aPrice = Math.min(...a.offers.map((o) => o.pricePaise));
        const bPrice = Math.min(...b.offers.map((o) => o.pricePaise));
        if (sort === "price_asc") return aPrice - bPrice;
        if (sort === "price_desc") return bPrice - aPrice;
        if (sort === "rating") return b.ratingAvg - a.ratingAvg;
        if (sort === "popular") return b.soldCount - a.soldCount;
        return Date.parse(b.createdAt) - Date.parse(a.createdAt);
      });
      const page = params.page ?? 1;
      const limit = params.limit ?? 12;
      const total = items.length;
      const paged = items.slice((page - 1) * limit, page * limit);
      return {
        items: paged,
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      };
    }
    const res = await apiGet<ApiResponse<PaginatedResponse<MasterProduct>>>("/products", { params });
    return res.data;
  },

  async getById(id: string): Promise<MasterProduct | null> {
    if (isMockApiMode()) {
      return getMockDb().products.find((p) => p.id === id) ?? null;
    }
    const res = await apiGet<ApiResponse<MasterProduct>>(`/products/${id}`);
    return res.data;
  },

  async addReview(productId: string, input: { rating: number; comment: string }): Promise<ProductReview> {
    if (isMockApiMode()) {
      const db = getMockDb();
      const user = getMockCurrentUser();
      const review: ProductReview = {
        id: `rev-${crypto.randomUUID().slice(0, 8)}`,
        productId,
        userId: user?.id ?? "guest",
        reviewerName: user?.fullName ?? "Verified Shopper",
        rating: input.rating,
        comment: input.comment.trim(),
        createdAt: new Date().toISOString(),
      };
      db.products = db.products.map((p) =>
        p.id === productId
          ? {
              ...p,
              reviews: [review, ...p.reviews],
              ratingCount: p.ratingCount + 1,
            }
          : p,
      );
      saveMockDb(db);
      return review;
    }
    const res = await apiPost<ApiResponse<ProductReview>>(`/products/${productId}/reviews`, input);
    return res.data;
  },

  async upsertVendorProduct(input: {
    id?: string;
    name: string;
    description: string;
    categoryId: string;
    subcategoryId?: string;
    brandId: string;
    sku: string;
    pricePaise: number;
    discountPercent: number;
    stock: number;
    deliveryChargePaise: number;
    estimatedDeliveryDays: string;
    images: string[];
    attributes?: Record<string, string | number | boolean>;
    vendorId: string;
    vendorName: string;
  }): Promise<MasterProduct> {
    if (isMockApiMode()) {
      const db = getMockDb();
      const cat = db.categories.find((c) => c.id === input.categoryId) ?? db.categories[0]!;
      const brand = db.brands.find((b) => b.id === input.brandId) ?? db.brands[0]!;
      const offer: VendorOffer = {
        id: `offer-${crypto.randomUUID().slice(0, 6)}`,
        productId: input.id ?? "",
        vendorId: input.vendorId,
        vendorName: input.vendorName,
        vendorSlug: input.vendorName.toLowerCase().replace(/\s+/g, "-"),
        vendorRating: 4.8,
        pricePaise: input.pricePaise,
        discountPercent: input.discountPercent,
        stock: input.stock,
        deliveryChargePaise: input.deliveryChargePaise,
        estimatedDeliveryDays: input.estimatedDeliveryDays,
        sku: input.sku,
        status: "pending",
        isActive: true,
      };
      if (input.id) {
        let updatedProduct: MasterProduct | null = null;
        db.products = db.products.map((p) => {
          if (p.id !== input.id) return p;
          const existingOffer = p.offers.find((o) => o.vendorId === input.vendorId);
          const nextOffers = existingOffer
            ? p.offers.map((o) =>
                o.vendorId === input.vendorId
                  ? { ...o, ...offer, id: o.id, productId: p.id, status: o.status }
                  : o,
              )
            : [...p.offers, { ...offer, productId: p.id }];
          updatedProduct = {
            ...p,
            name: input.name,
            description: input.description,
            categoryId: cat.id,
            categoryName: cat.name,
            categorySlug: cat.slug,
            brandId: brand.id,
            brandName: brand.name,
            images: input.images.length ? input.images : p.images,
            offers: nextOffers,
          };
          return updatedProduct;
        });
        saveMockDb(db);
        if (!updatedProduct) throw new Error("Product not found");
        return updatedProduct;
      }
      const id = `prod-${crypto.randomUUID().slice(0, 8)}`;
      offer.productId = id;
      const created: MasterProduct = {
        id,
        name: input.name,
        slug: input.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        description: input.description,
        categoryId: cat.id,
        categoryName: cat.name,
        categorySlug: cat.slug,
        brandId: brand.id,
        brandName: brand.name,
        images: input.images,
        specifications: { SKU: input.sku },
        variants: [{ id: `var-${id}`, sku: input.sku, label: "Standard", attributes: {}, pricePaise: input.pricePaise, stock: input.stock }],
        offers: [offer],
        reviews: [],
        ratingAvg: 0,
        ratingCount: 0,
        soldCount: 0,
        isFeatured: false,
        isTrending: false,
        isSpecialList: false,
        approvalStatus: "pending",
        createdAt: new Date().toISOString(),
      };
      db.products.unshift(created);
      saveMockDb(db);
      return created;
    }
    if (input.id) {
      const res = await apiPatch<ApiResponse<MasterProduct>>(`/products/${input.id}`, input);
      return res.data;
    }
    const res = await apiPost<ApiResponse<MasterProduct>>("/products", input);
    return res.data;
  },

  async remove(id: string): Promise<void> {
    if (isMockApiMode()) {
      const db = getMockDb();
      db.products = db.products.filter((p) => p.id !== id);
      saveMockDb(db);
      return;
    }
    await apiDelete(`/products/${id}`);
  },

  async getSettings(): Promise<ProductSettings> {
    const res = await apiGet<ApiResponse<ProductSettings>>("/product-settings");
    return res.data;
  },

  async updateSettings(payload: Partial<ProductSettings>): Promise<ProductSettings> {
    const res = await apiPatch<ApiResponse<ProductSettings>>("/admin/product-settings", payload);
    return res.data;
  },

  async getAttributeSets(): Promise<AttributeSet[]> {
    const res = await apiGet<ApiResponse<AttributeSet[]>>("/attribute-sets");
    return res.data;
  },

  async generateSku(name: string, categoryId?: string): Promise<{ sku: string; slug: string }> {
    const res = await apiGet<ApiResponse<{ sku: string; slug: string }>>("/products/generate-sku", {
      params: { name, categoryId },
    });
    return res.data;
  },

  async listVendorProducts(params?: {
    q?: string;
    categoryId?: string;
    subcategoryId?: string;
    status?: string;
    stockStatus?: string;
    sort?: string;
    page?: number;
    limit?: number;
  }): Promise<PaginatedResponse<MasterProduct>> {
    const res = await apiGet<ApiResponse<PaginatedResponse<MasterProduct>>>("/vendor/products", { params });
    return res.data;
  },

  async getVendorProductById(
    id: string,
  ): Promise<MasterProduct & { approvalHistory?: ProductApprovalHistoryEntry[] }> {
    const res = await apiGet<
      ApiResponse<MasterProduct & { approvalHistory?: ProductApprovalHistoryEntry[] }>
    >(`/vendor/products/${id}`);
    return res.data;
  },

  async createFullProduct(payload: Record<string, unknown>): Promise<MasterProduct> {
    const res = await apiPost<ApiResponse<MasterProduct>>("/products", payload);
    return res.data;
  },

  async updateFullProduct(id: string, payload: Record<string, unknown>): Promise<MasterProduct> {
    const res = await apiPatch<ApiResponse<MasterProduct>>(`/products/${id}`, payload);
    return res.data;
  },

  async duplicateVendorProduct(id: string): Promise<MasterProduct> {
    const res = await apiPost<ApiResponse<MasterProduct>>(`/vendor/products/${id}/duplicate`, {});
    return res.data;
  },

  async toggleVendorProduct(id: string, isEnabled?: boolean): Promise<MasterProduct> {
    const res = await apiPatch<ApiResponse<MasterProduct>>(`/vendor/products/${id}/toggle`, {
      isEnabled,
    });
    return res.data;
  },

  async listVendorReviews(params?: {
    status?: string;
    rating?: number;
    q?: string;
  }): Promise<Array<ProductReview & { productName: string; productImage: string; productSku: string }>> {
    const res = await apiGet<
      ApiResponse<Array<ProductReview & { productName: string; productImage: string; productSku: string }>>
    >("/vendor/reviews", { params });
    return res.data;
  },

  async replyVendorReview(
    productId: string,
    reviewId: string,
    payload: { vendorReply?: string; status?: "approved" | "rejected" },
  ): Promise<void> {
    await apiPatch(`/vendor/reviews/${productId}/${reviewId}`, payload);
  },

  async adminApproveProduct(id: string): Promise<MasterProduct> {
    const res = await apiPost<ApiResponse<MasterProduct>>(`/admin/products/${id}/approve`, {});
    return res.data;
  },

  async adminRejectProduct(id: string, reason: string): Promise<MasterProduct> {
    const res = await apiPost<ApiResponse<MasterProduct>>(`/admin/products/${id}/reject`, { reason });
    return res.data;
  },
};
