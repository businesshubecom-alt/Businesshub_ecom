"use client";

import { useQuery } from "@tanstack/react-query";
import { useMe } from "./auth";
import { getDemoSellerApplication, getDemoSellerApplicationStatus } from "./demo-session";
import { demoEnquiry } from "./demo-data";
import { getDemoProducts } from "./demo-products";
import { getDemoOrders } from "./demo-orders";
import type { DemoProduct } from "./demo-data";
import type { SellerEnquiry, SellerEnquiryEvent } from "./types";

export type SellerDashboardProduct = Pick<
  DemoProduct,
  | "id"
  | "name"
  | "description"
  | "price_paise"
  | "discount_percent"
  | "stock"
  | "status"
  | "is_active"
  | "seller_id"
  | "rejection_reason"
  | "created_at"
  | "updated_at"
> & {
  category_id: string | null;
  pending_changes: unknown;
  category?: DemoProduct["category"] | null;
  image_url?: string | null;
};

export type SellerDashboardOrder = {
  id: string;
  order_id: string;
  user_id: string;
  product_id: string | null;
  seller_id: string;
  product_name: string;
  product_image: string | null;
  unit_price_paise: number;
  quantity: number;
  line_total_paise: number;
  status: string;
  carrier: string | null;
  tracking_number: string | null;
  created_at: string;
  updated_at: string;
  order: {
    order_number: string;
    status: string;
    created_at: string;
    ship_name: string;
    ship_city: string;
    ship_state: string;
  } | null;
};

export function useEnquiryStatus() {
  const { data: me } = useMe();
  return useQuery<SellerEnquiry | null>({
    queryKey: ["seller-enquiry-status", me?.id],
    enabled: !!me,
    queryFn: async () => {
      const application = getDemoSellerApplication(me?.id);
      if (application) return application;
      const status = getDemoSellerApplicationStatus(me?.id);
      if (!status) return null;
      return {
        ...demoEnquiry,
        status,
        rejection_reason: status === "rejected" ? "KYC documents need to be updated." : null,
      };
    },
  });
}

export function useEnquiryEvents(enquiryId: string | undefined) {
  return useQuery<SellerEnquiryEvent[]>({
    queryKey: ["seller-enquiry-events", enquiryId],
    enabled: !!enquiryId,
    queryFn: async () => [
      {
        id: "ev1",
        enquiry_id: enquiryId ?? "demo-enquiry",
        status: "pending",
        note: "Application submitted",
        actor_id: "demo-seller",
        created_at: "2026-12-01T09:00:00Z",
      },
      {
        id: "ev2",
        enquiry_id: enquiryId ?? "demo-enquiry",
        status: "under_review",
        note: "Application is under review",
        actor_id: "demo-admin",
        created_at: "2026-12-01T14:00:00Z",
      },
      {
        id: "ev3",
        enquiry_id: enquiryId ?? "demo-enquiry",
        status: "approved",
        note: "Seller application approved",
        actor_id: "demo-admin",
        created_at: "2026-12-02T10:00:00Z",
      },
    ],
  });
}

export function useSellerProducts() {
  const { data: me } = useMe();
  return useQuery<SellerDashboardProduct[]>({
    queryKey: ["seller-products", me?.seller?.id],
    enabled: !!me?.seller?.id,
    queryFn: async () =>
      getDemoProducts()
        .filter((product) => product.seller_id === me?.seller?.id || product.seller_id === "demo-seller")
        .map((product) => ({ ...product, image_url: product.images[0]?.url ?? null })),
  });
}

export function useSellerOrders() {
  const { data: me } = useMe();
  return useQuery<SellerDashboardOrder[]>({
    queryKey: ["seller-orders", me?.seller?.id],
    enabled: !!me?.seller?.id,
    queryFn: async () =>
      getDemoOrders().flatMap((order) =>
        order.items
          .filter((item) => item.seller_id === me?.seller?.id || item.seller_id === "demo-seller")
          .map((item) => ({
            ...item,
            order: {
              order_number: order.order_number,
              status: order.status,
              created_at: order.created_at,
              ship_name: order.ship_name,
              ship_city: order.ship_city,
              ship_state: order.ship_state,
            },
          })),
      ),
  });
}
