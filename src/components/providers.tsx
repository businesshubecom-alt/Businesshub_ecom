"use client";

import { useEffect, type ReactNode } from "react";
import { Provider } from "react-redux";
import { Toaster } from "@/components/ui/sonner";
import { store } from "@/store";
import { hydrateSession } from "@/store/slices/authSlice";
import { fetchCart } from "@/store/slices/cartSlice";

function SessionBootstrapper() {
  useEffect(() => {
    void store.dispatch(hydrateSession()).then((res) => {
      if (hydrateSession.fulfilled.match(res) && res.payload.user) {
        void store.dispatch(fetchCart());
      }
    });
    const onUnauthorized = () => {
      void store.dispatch(hydrateSession());
    };
    window.addEventListener("bznesshub:unauthorized", onUnauthorized);
    return () => window.removeEventListener("bznesshub:unauthorized", onUnauthorized);
  }, []);
  return null;
}

export function Providers({ children }: { children: ReactNode }) {
  return (
    <Provider store={store}>
      <SessionBootstrapper />
      {children}
      <Toaster richColors position="top-right" />
    </Provider>
  );
}
