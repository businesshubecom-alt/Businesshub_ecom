import type { Category, CategoryAttribute, Subcategory } from "@/types";

export function slugifyCategory(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function validateCategoryAttributes(
  schema: CategoryAttribute[],
  values: Record<string, unknown> | undefined,
): { valid: boolean; message ?: string; normalized: Record<string, string | number | boolean | string[]> } {
    const input = values ?? {};
    const normalized: Record<string, string | number | boolean | string[]> = {};

    for (const attr of schema) {
      const raw = input[attr.name];
      const isEmpty =
        raw === undefined ||
        raw === null ||
        (typeof raw === "string" && raw.trim() === "") ||
        (Array.isArray(raw) && raw.length === 0);

      if (attr.required && isEmpty) {
        return {
          valid: false,
          message: `${attr.label} is required for the selected category.`,
          normalized,
        };
      }

      if (isEmpty) continue;

      if (attr.type === "number") {
        const num = Number(raw);
        if (!Number.isFinite(num)) {
          return { valid: false, message: `${attr.label} must be a valid number.`, normalized };
        }
        normalized[attr.name] = num;
      } else if (attr.type === "boolean" || attr.type === "checkbox") {
        if (Array.isArray(raw)) {
          normalized[attr.name] = raw.map((x) => String(x).trim()).filter(Boolean);
        } else {
          normalized[attr.name] = raw === true || raw === "true" || raw === "1" || raw === "yes";
        }
      } else if (attr.type === "multiselect") {
        const arr = Array.isArray(raw)
          ? raw.map((x) => String(x).trim()).filter(Boolean)
          : String(raw)
            .split(",")
            .map((x) => x.trim())
            .filter(Boolean);
        if (attr.options && attr.options.length > 0) {
          const invalid = arr.find((item) => !attr.options!.includes(item));
          if (invalid) {
            return {
              valid: false,
              message: `${attr.label} contains invalid option "${invalid}". Allowed: ${attr.options.join(", ")}.`,
              normalized,
            };
          }
        }
        normalized[attr.name] = arr;
      } else if (attr.type === "select" || attr.type === "radio") {
        const str = String(raw).trim();
        if (attr.options && attr.options.length > 0 && !attr.options.includes(str)) {
          return {
            valid: false,
            message: `${attr.label} must be one of: ${attr.options.join(", ")}.`,
            normalized,
          };
        }
        normalized[attr.name] = str;
      } else if (attr.type === "date") {
        const str = String(raw).trim();
        if (Number.isNaN(Date.parse(str))) {
          return { valid: false, message: `${attr.label} must be a valid date.`, normalized };
        }
        normalized[attr.name] = str;
      } else {
        normalized[attr.name] = String(raw).trim();
      }
    }

    for (const [k, v] of Object.entries(input)) {
        if (normalized[k] !== undefined || v === undefined || v === null) continue;
        if (Array.isArray(v)) {
          const arr = v.map((x) => String(x).trim()).filter(Boolean);
          if (arr.length) normalized[k] = arr;
        } else if (typeof v === "number" || typeof v === "boolean") {
          normalized[k] = v;
        } else if (String(v).trim() !== "") {
          normalized[k] = String(v).trim();
        }
      }

      return { valid: true, normalized };
    }

    export function isCategoryEffectivelyActive(
      categoryId: string,
      byId: Map<string, Record<string, unknown>>,
    ): boolean {
      const visited = new Set<string>();
      let currentId: string | null = categoryId;

      while (currentId) {
        if (visited.has(currentId)) break;
        visited.add(currentId);
        const cat = byId.get(currentId);
        if (!cat) break;
        if (cat["isActive"] === false) return false;
        const parent = cat["parentCategory"];
        currentId = typeof parent === "string" && parent.length > 0 ? parent : null;
      }
      return true;
    }

    export function buildCategoryList(
      rawCategories: Array<Record<string, unknown>>,
      options?: {
        includeInactive?: boolean;
        productCountByCatId?: Map<string, number>;
        productCountBySubId?: Map<string, number>;
      },
    ): Category[] {
      const byId = new Map<string, Record<string, unknown>>();
      for (const raw of rawCategories) {
        byId.set(String(raw["id"]), raw);
      }

      const visibleRaw = options?.includeInactive
        ? rawCategories
        : rawCategories.filter((raw) => isCategoryEffectivelyActive(String(raw["id"]), byId));

      const sorted = [...visibleRaw].sort((a, b) => {
        const orderDiff = Number(a["displayOrder"] ?? 0) - Number(b["displayOrder"] ?? 0);
        if (orderDiff !== 0) return orderDiff;
        return String(a["name"] ?? "").localeCompare(String(b["name"] ?? ""));
      });

      const childrenMap = new Map<string, Category[]>();
      const normalizedMap = new Map<string, Category>();

      for (const raw of sorted) {
        const id = String(raw["id"]);
        const legacySubs = Array.isArray(raw["subcategories"])
          ? (raw["subcategories"] as Subcategory[]).map((s) => ({
            id: String(s.id),
            name: String(s.name),
            slug: String(s.slug),
            parentCategory: id,
            isActive: s.isActive !== false,
            productCount: options?.productCountBySubId?.get(String(s.id)) ?? 0,
          }))
          : [];

        const img = String(raw["image"] || raw["imageUrl"] || "");
        const cat: Category = {
          id,
          name: String(raw["name"] ?? ""),
          slug: String(raw["slug"] ?? ""),
          parentCategory: typeof raw["parentCategory"] === "string" && raw["parentCategory"] ? raw["parentCategory"] : null,
          imageUrl: img,
          image: img,
          description: String(raw["description"] ?? ""),
          attributes: Array.isArray(raw["attributes"]) ? (raw["attributes"] as CategoryAttribute[]) : [],
          isActive: raw["isActive"] !== false,
          displayOrder: Number(raw["displayOrder"] ?? 0),
          subcategories: legacySubs,
          productCount:
            (options?.productCountByCatId?.get(id) ?? 0) +
            (options?.productCountBySubId?.get(id) ?? 0),
          children: [],
          createdAt: raw["createdAt"] ? String(raw["createdAt"]) : "",
          updatedAt: raw["updatedAt"] ? String(raw["updatedAt"]) : null,
        };

        normalizedMap.set(id, cat);
        if (cat.parentCategory) {
          const list = childrenMap.get(cat.parentCategory) ?? [];
          list.push(cat);
          childrenMap.set(cat.parentCategory, list);
        }
      }

      for (const cat of normalizedMap.values()) {
        const childDocs = childrenMap.get(cat.id) ?? [];
        cat.children = childDocs;

        const existingSubIds = new Set(cat.subcategories.map((s) => s.id));
        for (const child of childDocs) {
          if (!existingSubIds.has(child.id)) {
            cat.subcategories.push({
              id: child.id,
              name: child.name,
              slug: child.slug,
              parentCategory: cat.id,
              isActive: child.isActive !== false,
              productCount: child.productCount ?? 0,
            });
          }
        }
      }

      return sorted.map((raw) => normalizedMap.get(String(raw["id"]))!).filter(Boolean);
    }

