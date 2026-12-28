import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { cartService } from "@/services/cart.service";
import type { CartItem } from "@/types";

export interface CartState {
  items: CartItem[];
  loading: boolean;
  error: string | null;
}

const initialState: CartState = {
  items: [],
  loading: false,
  error: null,
};

export const fetchCart = createAsyncThunk("cart/fetch", () => cartService.getCart());

export const addToCart = createAsyncThunk("cart/add", (item: Omit<CartItem, "id">) => cartService.addItem(item));

export const updateCartQty = createAsyncThunk(
  "cart/updateQty",
  ({ itemId, quantity }: { itemId: string; quantity: number }) => cartService.updateQuantity(itemId, quantity),
);

export const removeCartItem = createAsyncThunk("cart/remove", (itemId: string) => cartService.removeItem(itemId));

export const clearCart = createAsyncThunk("cart/clear", async () => {
  await cartService.clear();
  return [] as CartItem[];
});

const cartSlice = createSlice({
  name: "cart",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchCart.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchCart.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(addToCart.fulfilled, (state, action) => {
        state.items = action.payload;
      })
      .addCase(updateCartQty.fulfilled, (state, action) => {
        state.items = action.payload;
      })
      .addCase(removeCartItem.fulfilled, (state, action) => {
        state.items = action.payload;
      })
      .addCase(clearCart.fulfilled, (state) => {
        state.items = [];
      });
  },
});

export default cartSlice.reducer;
