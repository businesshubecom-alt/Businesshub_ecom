"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { errMsg } from "./format";
import { useMe } from "./auth";
import { demoProducts } from "./demo-data";
import { getDemoProducts } from "./demo-products";

export type CartLine = {
  id: string;
  quantity: number;
  product: {
    id: string;
    name: string;
    price_paise: number;
    discount_percent: number;
    stock: number;
    status: string;
    is_active: boolean;
    seller: { store_name: string } | null;
    images: { url: string; sort_order: number }[];
  } | null;
};

export function getDemoCart(): CartLine[] {
  if (typeof window === "undefined") return [];
  const raw = window.sessionStorage.getItem("bznesshub_demo_cart");
  if (!raw) return [];
  try {
    return JSON.parse(raw) as CartLine[];
  } catch {
    return [];
  }
}

export function setDemoCart(lines: CartLine[]) {
  if (typeof window !== "undefined") {
    window.sessionStorage.setItem("bznesshub_demo_cart", JSON.stringify(lines));
  }
}

export function getDemoWishlist(): string[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(window.sessionStorage.getItem("bznesshub_demo_wishlist") ?? "[]") as string[];
  } catch {
    return [];
  }
}

export function setDemoWishlist(ids: string[]) {
  if (typeof window !== "undefined") {
    window.sessionStorage.setItem("bznesshub_demo_wishlist", JSON.stringify(ids));
  }
}

export function useCart() {
  const { data: me } = useMe();
  return useQuery({
    queryKey: ["cart", me?.cartId],
    enabled: !!me?.cartId,
    queryFn: async () => {
      const saved = getDemoCart();
      if (typeof window !== "undefined" && window.sessionStorage.getItem("bznesshub_demo_cart") !== null) return saved;
      const p = demoProducts[0]!;
      const lines: CartLine[] = [
        {
          id: "demo-cart-line",
          quantity: 1,
          product: {
            id: p.id,
            name: p.name,
            price_paise: p.price_paise,
            discount_percent: p.discount_percent,
            stock: p.stock,
            status: p.status,
            is_active: p.is_active,
            seller: { store_name: p.seller.store_name },
            images: p.images.map((i) => ({ url: i.url, sort_order: i.sort_order })),
          },
        },
      ];
      setDemoCart(lines);
      return lines;
    },
  });
}

export function useWishlistIds() {
  const { data: me } = useMe();
  return useQuery({
    queryKey: ["wishlist-ids", me?.wishlistId],
    enabled: !!me?.wishlistId,
    queryFn: async () => {
      if (typeof window !== "undefined" && window.sessionStorage.getItem("bznesshub_demo_wishlist") !== null) {
        return getDemoWishlist();
      }
      return [demoProducts[1]!.id, demoProducts[3]!.id];
    },
  });
}

const needSignIn = () => toast.info("Please sign in first", { description: "Sign in or create an account to continue." });

export function useAddToCart() {
  const { data: me } = useMe();
  const qc = useQueryClient();
  const router = useRouter();
  return useMutation({
    mutationFn: async (productId: string) => {
      if (!me) {
        needSignIn();
        router.push("/auth");
        return false;
      }
      const lines = getDemoCart();
      const existing = lines.find((line) => line.product?.id === productId);
      if (existing) {
        existing.quantity = Math.min(existing.quantity + 1, 99);
        setDemoCart([...lines]);
      } else {
        const p = getDemoProducts().find((item) => item.id === productId && item.status === "approved" && item.is_active);
        if (!p) return false;
        setDemoCart([
          ...lines,
          {
            id: `demo-cart-${productId}`,
            quantity: 1,
            product: {
              id: p.id,
              name: p.name,
              price_paise: p.price_paise,
              discount_percent: p.discount_percent,
              stock: p.stock,
              status: p.status,
              is_active: p.is_active,
              seller: { store_name: p.seller.store_name },
              images: p.images.map((i) => ({ url: i.url, sort_order: i.sort_order })),
            },
          },
        ]);
      }
      return true;
    },
    onSuccess: (added) => {
      if (!added) return;
      toast.success("Added to cart");
      void qc.invalidateQueries({ queryKey: ["cart"] });
    },
    onError: (e) => toast.error(errMsg(e)),
  });
}

export function useToggleWishlist() {
  const { data: me } = useMe();
  const qc = useQueryClient();
  const { data: ids } = useWishlistIds();
  return useMutation({
    mutationFn: async (productId: string) => {
      if (!me?.wishlistId) {
        needSignIn();
        return null;
      }
      const current = ids ?? getDemoWishlist();
      const exists = current.includes(productId);
      setDemoWishlist(exists ? current.filter((id) => id !== productId) : [...current, productId]);
      return exists ? "Removed from wishlist" : "Saved to wishlist";
    },
    onSuccess: (msg) => {
      if (!msg) return;
      toast.success(msg);
      void qc.invalidateQueries({ queryKey: ["wishlist-ids"] });
      void qc.invalidateQueries({ queryKey: ["wishlist"] });
    },
    onError: (e) => toast.error(errMsg(e)),
  });
}

/** Runs a change, shows the result and refreshes everything on screen. */
export function useAction<T>(fn: (input: T) => Promise<unknown>, success: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      toast.success(success);
      void qc.invalidateQueries();
    },
    onError: (e) => toast.error(errMsg(e)),
  });
}
