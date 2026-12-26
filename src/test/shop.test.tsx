import { act, renderHook } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { PropsWithChildren } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { pushMock, toastInfoMock } = vi.hoisted(() => ({
  pushMock: vi.fn(),
  toastInfoMock: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
}));

vi.mock("@/lib/auth", () => ({
  useMe: () => ({ data: null }),
}));

vi.mock("sonner", () => ({
  toast: { info: toastInfoMock, success: vi.fn(), error: vi.fn() },
}));

import { useAddToCart } from "@/lib/shop";

function createWrapper() {
  const queryClient = new QueryClient();
  return function Wrapper({ children }: PropsWithChildren) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  };
}

describe("useAddToCart", () => {
  beforeEach(() => {
    pushMock.mockReset();
    toastInfoMock.mockReset();
    window.sessionStorage.clear();
  });

  it("redirects signed-out shoppers to sign in", async () => {
    const { result } = renderHook(() => useAddToCart(), { wrapper: createWrapper() });

    await act(async () => {
      await expect(result.current.mutateAsync("product-id")).resolves.toBe(false);
    });

    expect(pushMock).toHaveBeenCalledWith("/auth");
    expect(toastInfoMock).toHaveBeenCalled();
  });
});
