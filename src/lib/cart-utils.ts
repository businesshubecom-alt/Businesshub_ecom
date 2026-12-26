import { salePrice } from "./format";
import type { CartLine } from "./shop";

export const lineAvailable = (l: CartLine) =>
  !!l.product && l.product.status === "approved" && l.product.is_active && l.product.stock >= l.quantity;

export const lineTotal = (l: CartLine) =>
  l.product ? salePrice(l.product.price_paise, l.product.discount_percent) * l.quantity : 0;
