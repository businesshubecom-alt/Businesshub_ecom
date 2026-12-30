import { describe, expect, it } from "vitest";
import { normalizeCloudinaryCloudName } from "@/lib/cloudinary-config";

describe("Cloudinary configuration", () => {
  it("normalizes the cloud name for Cloudinary API URLs", () => {
    expect(normalizeCloudinaryCloudName(" Businesshub ")).toBe("businesshub");
    expect(normalizeCloudinaryCloudName(undefined)).toBeNull();
    expect(normalizeCloudinaryCloudName("  ")).toBeNull();
  });
});
