import { beforeEach, describe, expect, it } from "vitest";
import { demoNotifications } from "@/lib/demo-data";
import {
  addDemoNotification,
  getDemoNotifications,
  isDemoNotificationRead,
  markAllDemoNotificationsRead,
  markDemoNotificationRead,
} from "@/lib/demo-session";

describe("demo product review notifications", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
  });

  it("does not show a product-approved notification before the admin reviews it", () => {
    const sellerDefaults = demoNotifications.filter((item) => item.user_id === "demo-seller");
    expect(sellerDefaults.some((item) => item.type === "product_approved")).toBe(false);
    expect(getDemoNotifications("demo-seller")).toEqual([]);
  });

  it("shows approval or rejection updates only to the seller account after review", () => {
    addDemoNotification({
      id: "review-result",
      user_id: "demo-seller",
      type: "product_rejected",
      title: "Product rejected",
      body: "Please add clearer product details.",
      link: "/seller/products",
      is_read: false,
      created_at: new Date().toISOString(),
    });
    addDemoNotification({
      id: "other-account",
      user_id: "demo-customer",
      type: "order_placed",
      title: "Order placed",
      body: "Your order was placed.",
      link: "/orders",
      is_read: false,
      created_at: new Date().toISOString(),
    });

    expect(getDemoNotifications("demo-seller").map((item) => item.type)).toEqual(["product_rejected"]);
  });

  it("persists read state for dynamic and seeded notifications", () => {
    addDemoNotification({
      id: "seller-update",
      user_id: "demo-seller",
      type: "product_rejected",
      title: "Product rejected",
      body: "Reason supplied by the admin.",
      link: "/seller/products",
      is_read: false,
      created_at: new Date().toISOString(),
    });

    markDemoNotificationRead("demo-seller", "seller-update");
    expect(getDemoNotifications("demo-seller")[0]?.is_read).toBe(true);

    const seeded = demoNotifications.find((item) => item.user_id === "demo-seller");
    expect(seeded).toBeDefined();
    markAllDemoNotificationsRead("demo-seller", seeded ? [seeded.id] : []);
    expect(seeded ? isDemoNotificationRead(seeded.id) : false).toBe(true);
  });
});
