import { createSlice } from "@reduxjs/toolkit";

export interface UiState {
  searchQuery: string;
  mobileMenuOpen: boolean;
}

const initialState: UiState = {
  searchQuery: "",
  mobileMenuOpen: false,
};

const uiSlice = createSlice({
  name: "ui",
  initialState,
  reducers: {
    setSearchQuery(state, action: { payload: string }) {
      state.searchQuery = action.payload;
    },
    setMobileMenuOpen(state, action: { payload: boolean }) {
      state.mobileMenuOpen = action.payload;
    },
  },
});

export const { setSearchQuery, setMobileMenuOpen } = uiSlice.actions;
export default uiSlice.reducer;
