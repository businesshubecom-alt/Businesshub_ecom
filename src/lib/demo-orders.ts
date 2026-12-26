import { getDemoProducts } from "./demo-products";
import { salePrice } from "./format";
import { addDemoNotification, getDemoSellerApproved } from "./demo-session";

export type DemoOrderItem = {
  id: string;
  order_id: string;
  user_id: string;
  product_id: string;
  seller_id: string;
  seller_user_id?: string;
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
};

export type DemoOrder = {
  id: string;
  order_number: string;
  user_id: string;
  status: string;
  payment_method: string;
  payment_status: string;
  subtotal_paise: number;
  total_paise: number;
  ship_name: string;
  ship_phone: string;
  ship_line1: string;
  ship_line2: string;
  ship_city: string;
  ship_state: string;
  ship_pincode: string;
  created_at: string;
  updated_at: string;
  items: DemoOrderItem[];
};

const STORAGE_KEY = "bznesshub_demo_orders";
const seededOrders: DemoOrder[] = [
  {
    id: "demo-order-1",
    order_number: "BZ-DEMO-001",
    user_id: "demo-customer",
    status: "shipped",
    payment_method: "cod",
    payment_status: "pending",
    subtotal_paise: 499800,
    total_paise: 499800,
    ship_name: "Customer Demo",
    ship_phone: "9999999999",
    ship_line1: "Demo address",
    ship_line2: "Near city center",
    ship_city: "Hyderabad",
    ship_state: "Telangana",
    ship_pincode: "500001",
    created_at: "2026-12-10T10:00:00Z",
    updated_at: "2026-12-10T12:00:00Z",
    items: [
      {
        id: "demo-order-item-1",
        order_id: "demo-order-1",
        user_id: "demo-customer",
        product_id: "11111111-1111-4111-8111-111111111111",
        seller_id: "demo-seller",
        product_name: "Wireless Bluetooth Headphones",
        product_image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800",
        unit_price_paise: 249900,
        quantity: 2,
        line_total_paise: 499800,
        status: "shipped",
        carrier: "BlueDart",
        tracking_number: "DEMO123456",
        created_at: "2026-12-10T10:00:00Z",
        updated_at: "2026-12-10T12:00:00Z",
      },
    ],
  },
  {
    id: "demo-order-2",
    order_number: "BZ-DEMO-002",
    user_id: "demo-customer",
    status: "delivered",
    payment_method: "cod",
    payment_status: "paid",
    subtotal_paise: 149900,
    total_paise: 149900,
    ship_name: "Priya Nair",
    ship_phone: "9888888888",
    ship_line1: "12 Lake View Road",
    ship_line2: "",
    ship_city: "Chennai",
    ship_state: "Tamil Nadu",
    ship_pincode: "600028",
    created_at: "2026-12-09T10:00:00Z",
    updated_at: "2026-12-10T08:00:00Z",
    items: [
      {
        id: "demo-order-item-2",
        order_id: "demo-order-2",
        user_id: "demo-customer",
        product_id: "22222222-2222-4222-8222-222222222222",
        seller_id: "demo-seller-2",
        product_name: "Premium Cotton Hoodie",
        product_image: "https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=800",
        unit_price_paise: 149900,
        quantity: 1,
        line_total_paise: 149900,
        status: "delivered",
        carrier: "Delhivery",
        tracking_number: "DEMO987654",
        created_at: "2026-12-09T10:00:00Z",
        updated_at: "2026-12-10T08:00:00Z",
      },
    ],
  },
];

export function getDemoOrders(): DemoOrder[] {
  if (typeof window === "undefined") return seededOrders;
  try {
    const saved = window.sessionStorage.getItem(STORAGE_KEY);
    return saved ? (JSON.parse(saved) as DemoOrder[]) : seededOrders;
  } catch {
    return seededOrders;
  }
}

function saveDemoOrders(orders: DemoOrder[]) {
  if (typeof window !== "undefined") {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(orders));
  }
}

export function createDemoOrder(
  lines: {
    quantity: number;
    product: {
      id: string;
      name: string;
      price_paise: number;
      discount_percent: number;
      images: { url: string; sort_order: number }[];
    } | null;
  }[],
  address: {
    full_name: string;
    phone: string;
    line1: string;
    line2: string;
    city: string;
    state: string;
    pincode: string;
  },
): DemoOrder {
  const now = new Date().toISOString();
  const id = `demo-order-${crypto.randomUUID()}`;
  const items = lines.flatMap(({ quantity, product }) => {
    if (!product) return [];
    const catalogProduct = getDemoProducts().find((item) => item.id === product.id);
    const unitPrice = salePrice(product.price_paise, product.discount_percent);
    const sellerId = catalogProduct?.seller_id ?? "demo-seller";
    const sellerUserId = catalogProduct?.seller_user_id
      ?? (sellerId === "demo-seller" && getDemoSellerApproved() ? "demo-customer" : sellerId);
    return [
      {
        id: crypto.randomUUID(),
        order_id: id,
        user_id: "demo-customer",
        product_id: product.id,
        seller_id: sellerId,
        seller_user_id: sellerUserId,
        product_name: product.name,
        product_image: product.images[0]?.url ?? null,
        unit_price_paise: unitPrice,
        quantity,
        line_total_paise: unitPrice * quantity,
        status: "placed",
        carrier: null,
        tracking_number: null,
        created_at: now,
        updated_at: now,
      },
    ];
  });
  const total = items.reduce((sum, item) => sum + item.line_total_paise, 0);
  const order: DemoOrder = {
    id,
    order_number: `BZ-DEMO-${Date.now().toString().slice(-6)}`,
    user_id: "demo-customer",
    status: "placed",
    payment_method: "cod",
    payment_status: "pending",
    subtotal_paise: total,
    total_paise: total,
    ship_name: address.full_name,
    ship_phone: address.phone,
    ship_line1: address.line1,
    ship_line2: address.line2,
    ship_city: address.city,
    ship_state: address.state,
    ship_pincode: address.pincode,
    created_at: now,
    updated_at: now,
    items,
  };
  saveDemoOrders([order, ...getDemoOrders()]);
  addDemoNotification({
    id: crypto.randomUUID(),
    user_id: order.user_id,
    type: "order_placed",
    title: "Order placed",
    body: `Order ${order.order_number} was placed successfully.`,
    link: `/orders/${order.id}`,
    is_read: false,
    created_at: now,
  });
  const sellerItems = new Map<string, DemoOrderItem[]>();
  for (const item of items) {
    const sellerUserId = item.seller_user_id ?? item.seller_id;
    sellerItems.set(sellerUserId, [...(sellerItems.get(sellerUserId) ?? []), item]);
  }
  for (const [sellerUserId, sellerOrderItems] of sellerItems) {
    addDemoNotification({
      id: crypto.randomUUID(),
      user_id: sellerUserId,
      type: "order_new",
      title: "New order received",
      body: `Order ${order.order_number} includes ${sellerOrderItems.map((item) => item.product_name).join(", ")}.`,
      link: "/seller/orders",
      is_read: false,
      created_at: now,
    });
  }
  return order;
}

export function updateDemoOrderItem(
  id: string,
  update: Partial<Pick<DemoOrderItem, "status" | "carrier" | "tracking_number">>,
): boolean {
  const now = new Date().toISOString();
  let updatedItem: DemoOrderItem | undefined;
  let previousStatus: string | undefined;
  if (update.status) {
    const orderedStatuses = ["placed", "processing", "shipped", "delivered"];
    const currentItem = getDemoOrders().flatMap((order) => order.items).find((item) => item.id === id);
    if (!currentItem) return false;
    const currentRank = orderedStatuses.indexOf(currentItem.status);
    const nextRank = orderedStatuses.indexOf(update.status);
    if (currentRank < 0 || nextRank < 0 || nextRank < currentRank) {
      throw new Error("Order status cannot move backwards or to an unsupported status.");
    }
    previousStatus = currentItem.status;
  }
  const orders = getDemoOrders().map((order) => {
    const items = order.items.map((item) => {
      if (item.id !== id) return item;
      updatedItem = { ...item, ...update, updated_at: now };
      return updatedItem;
    });
    if (items.every((item) => item.id !== id)) return order;
    const status = items.every((item) => item.status === "delivered")
      ? "delivered"
      : items.some((item) => item.status === "shipped")
        ? "shipped"
        : items.some((item) => item.status === "processing")
          ? "processing"
          : "placed";
    return { ...order, items, status, updated_at: now };
  });
  if (!updatedItem) return false;
  saveDemoOrders(orders);
  if (updatedItem && update.status && previousStatus !== update.status) {
    const tracking = [updatedItem.carrier, updatedItem.tracking_number].filter(Boolean).join(" · ");
    addDemoNotification({
      id: crypto.randomUUID(),
      user_id: updatedItem.user_id,
      type: "order_status",
      title: "Order status updated",
      body: `${updatedItem.product_name} is now ${updatedItem.status}.${tracking ? ` Tracking: ${tracking}.` : ""}`,
      link: `/orders/${updatedItem.order_id}`,
      is_read: false,
      created_at: now,
    });
  }
  return true;
}

export function updateDemoOrderPayment(id: string, paymentStatus: string) {
  saveDemoOrders(
    getDemoOrders().map((order) =>
      order.id === id
        ? { ...order, payment_status: paymentStatus, updated_at: new Date().toISOString() }
        : order,
    ),
  );
}

export function cancelDemoOrder(id: string) {
  const now = new Date().toISOString();
  saveDemoOrders(
    getDemoOrders().map((order) =>
      order.id === id
        ? {
            ...order,
            status: "cancelled",
            updated_at: now,
            items: order.items.map((item) => ({ ...item, status: "cancelled", updated_at: now })),
          }
        : order,
    ),
  );
}
