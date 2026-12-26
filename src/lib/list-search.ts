import { queryOptions } from "@tanstack/react-query";
import { getHome, getProduct, listProducts } from "./catalog.actions";

export type ListSearch = { q?: string; min?: number; max?: number; sort?: string };

export function parseListSearch(s: Record<string, unknown>): ListSearch {
  const out: ListSearch = {};
  const q = s["q"];
  if (typeof q === "string" && q.trim()) out.q = q.trim().slice(0, 100);
  for (const key of ["min", "max"] as const) {
    const raw = s[key];
    const n = Number(raw);
    if (raw !== undefined && raw !== "" && Number.isFinite(n) && n >= 0) out[key] = n;
  }
  const sort = s["sort"];
  if (typeof sort === "string" && sort) out.sort = sort;
  return out;
}

export function buildSearchQueryString(search: ListSearch): string {
  const params = new URLSearchParams();
  if (search.q) params.set("q", search.q);
  if (search.min !== undefined) params.set("min", String(search.min));
  if (search.max !== undefined) params.set("max", String(search.max));
  if (search.sort) params.set("sort", search.sort);
  const str = params.toString();
  return str ? `?${str}` : "";
}

export const homeQuery = queryOptions({ queryKey: ["home"], queryFn: () => getHome() });

export const listQuery = (input: ListSearch & { category?: string }) =>
  queryOptions({ queryKey: ["products", input], queryFn: () => listProducts(input) });

export const productQuery = (id: string) =>
  queryOptions({ queryKey: ["product", id], queryFn: () => getProduct({ id }) });
