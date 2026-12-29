import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { authService, type LoginPayload, type RegisterPayload } from "@/services/auth.service";
import { userService } from "@/services/user.service";
import type { User } from "@/types";
import { errMsg } from "@/utils/format";

export interface AuthState {
  user: User | null;
  wishlistIds: string[];
  initialized: boolean;
  loading: boolean;
  error: string | null;
}

const initialState: AuthState = {
  user: null,
  wishlistIds: [],
  initialized: false,
  loading: false,
  error: null,
};

export const hydrateSession = createAsyncThunk("auth/hydrate", async () => {
  const user = await authService.me();
  const wishlistIds = user ? await userService.getWishlistIds().catch(() => []) : [];
  return { user, wishlistIds };
});

export const loginUser = createAsyncThunk(
  "auth/login",
  async (payload: LoginPayload, { rejectWithValue }) => {
    try {
      const user = await authService.login(payload);
      const wishlistIds = await userService.getWishlistIds().catch(() => []);
      return { user, wishlistIds };
    } catch (error) {
      return rejectWithValue(errMsg(error));
    }
  },
);

    export const registerUser = createAsyncThunk(
      "auth/register",
      async (payload: RegisterPayload, { rejectWithValue }) => {
        try {
          const user = await authService.register(payload);
          const wishlistIds = await userService.getWishlistIds().catch(() => []);
          return { user, wishlistIds };
        } catch (error) {
          return rejectWithValue(errMsg(error));
        }
      },
    );

    export const toggleWishlistItem = createAsyncThunk("auth/toggleWishlist", async (productId: string) => {
      return userService.toggleWishlist(productId);
    });

    export const logoutUser = createAsyncThunk("auth/logout", async () => {
      await authService.logout();
    });

    const authSlice = createSlice({
      name: "auth",
      initialState,
      reducers: {
        setAuthUser(state, action: { payload: User | null }) {
          state.user = action.payload;
          state.initialized = true;
        },
        clearAuthError(state) {
          state.error = null;
        },
      },
      extraReducers: (builder) => {
        builder
          .addCase(hydrateSession.pending, (state) => {
            state.loading = true;
          })
          .addCase(hydrateSession.fulfilled, (state, action) => {
            state.loading = false;
            state.initialized = true;
            state.user = action.payload.user;
            state.wishlistIds = action.payload.wishlistIds;
          })
          .addCase(hydrateSession.rejected, (state) => {
            state.loading = false;
            state.initialized = true;
            state.user = null;
          })
          .addCase(loginUser.pending, (state) => {
            state.loading = true;
            state.error = null;
          })
          .addCase(loginUser.fulfilled, (state, action) => {
            state.loading = false;
            state.initialized = true;
            state.user = action.payload.user;
            state.wishlistIds = action.payload.wishlistIds;
          })
          .addCase(loginUser.rejected, (state, action) => {
            state.loading = false;
            state.error = String(action.payload ?? "Login failed");
          })
      .addCase(registerUser.pending, (state) => {
            state.loading = true;
            state.error = null;
          })
      .addCase(registerUser.fulfilled, (state, action) => {
            state.loading = false;
            state.initialized = true;
            state.user = action.payload.user;
            state.wishlistIds = action.payload.wishlistIds;
          })
      .addCase(registerUser.rejected, (state, action) => {
            state.loading = false;
            state.error = String(action.payload ?? "Registration failed");
          })
          .addCase(toggleWishlistItem.fulfilled, (state, action) => {
            state.wishlistIds = action.payload;
          })
          .addCase(logoutUser.fulfilled, (state) => {
            state.user = null;
            state.wishlistIds = [];
            state.initialized = true;
          });
      },
    });

    export const { setAuthUser, clearAuthError } = authSlice.actions;
    export default authSlice.reducer;
