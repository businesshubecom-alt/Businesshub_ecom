import { QueryClient } from "@tanstack/react-query";
import { beforeEach, describe, expect, it } from "vitest";
import { getDemoRole, switchDemoSession } from "@/lib/demo-session";

describe("demo account switching", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
  });

  it("clears cached account data before activating the selected demo role", async () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(["me"], { email: "customer.demo@bznesshub.com" });

    await switchDemoSession(queryClient, "seller");

    expect(queryClient.getQueryData(["me"])).toBeUndefined();
    expect(getDemoRole()).toBe("seller");
    queryClient.clear();
  });
});
