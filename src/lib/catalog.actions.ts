"use server";

import { z } from "zod";
import { getCategoriesData, getHomeData, getProductData, listProductsData } from "./catalog.server";

export async function getCategories() {
  return getCategoriesData();
}

export async function getHome() {
  return getHomeData();
}

const listInput = z.object({
  q: z.string().max(100).optional(),
  category: z.string().max(100).optional(),
  min: z.number().optional(),
  max: z.number().optional(),
  sort: z.string().optional(),
});

export async function listProducts(input: z.infer<typeof listInput>) {
  const parsed = listInput.parse(input);
  return listProductsData(parsed);
}

export async function getProduct(input: { id: string }) {
  const parsed = z.object({ id: z.string().uuid() }).parse(input);
  return getProductData(parsed.id);
}
