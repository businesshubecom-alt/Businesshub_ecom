import { beforeEach, describe, expect, it } from "vitest";
import { createDemoOrder, getDemoOrders, updateDemoOrderItem } from "@/lib/demo-orders";
import { getDemoNotifications } from "@/lib/demo-session";

describe("demo order tracking", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
  });

  it("creates an order from the cart and saves carrier tracking updates", () => {
    const order = createDemoOrder(
      [
        {
          quantity: 2,
          product: {
            id: "11111111-1111-4111-8111-111111111111",
            name: "Wireless Bluetooth Headphones",
            price_paise: 249900,
            discount_percent: 20,
            images: [{ url: "https://example.test/headphones.jpg", sort_order: 0 }],
          },
        },
      ],
      {
        full_name: "Demo Buyer",
        phone: "9999999999",
        line1: "1 Demo Street",
        line2: "",
        city: "Hyderabad",
        state: "Telangana",
        pincode: "500001",
      },
    );

    expect(order.total_paise).toBe(399840);
    expect(getDemoOrders()[0]?.id).toBe(order.id);
    expect(getDemoNotifications("demo-customer").map((notification) => notification.type)).toContain("order_placed");

    updateDemoOrderItem(order.items[0]!.id, {
      status: "shipped",
      carrier: "Demo Express",
      tracking_number: "TRACK123",
    });

    expect(getDemoOrders()[0]?.status).toBe("shipped");
    expect(getDemoOrders()[0]?.items[0]?.tracking_number).toBe("TRACK123");
    expect(getDemoNotifications("demo-customer").filter((notification) => notification.type === "order_status")).toHaveLength(1);

    updateDemoOrderItem(order.items[0]!.id, { status: "shipped" });
    expect(getDemoNotifications("demo-customer").filter((notification) => notification.type === "order_status")).toHaveLength(1);
    expect(() => updateDemoOrderItem(order.items[0]!.id, { status: "processing" })).toThrow(/cannot move backwards/i);
  });
});
