import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { walletService } from "@/services/wallet.service";
import { withdrawalService } from "@/services/withdrawal.service";
import type { WalletBalances, WalletTransaction, WithdrawalRequest } from "@/types";

export interface WalletState {
  balances: WalletBalances | null;
  transactions: WalletTransaction[];
  withdrawals: WithdrawalRequest[];
  loading: boolean;
}

const initialState: WalletState = {
  balances: null,
  transactions: [],
  withdrawals: [],
  loading: false,
};

export const fetchMyWallet = createAsyncThunk("wallet/fetchMy", async () => {
  const [wallet, withdrawals] = await Promise.all([
    walletService.getMyWallet(),
    withdrawalService.listMyWithdrawals(),
  ]);
  return { ...wallet, withdrawals };
});

const walletSlice = createSlice({
  name: "wallet",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchMyWallet.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchMyWallet.fulfilled, (state, action) => {
        state.loading = false;
        state.balances = action.payload.balances;
        state.transactions = action.payload.transactions;
        state.withdrawals = action.payload.withdrawals;
      })
      .addCase(fetchMyWallet.rejected, (state) => {
        state.loading = false;
      });
  },
});

export default walletSlice.reducer;
