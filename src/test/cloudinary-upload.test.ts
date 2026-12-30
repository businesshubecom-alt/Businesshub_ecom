import { describe, expect, it } from "vitest";
import { getCloudinaryResourceType, uploadToCloudinary } from "@/lib/cloudinary";

describe("Cloudinary uploads", () => {
  it("uses raw uploads for non-image files", () => {
    expect(getCloudinaryResourceType("application/zip")).toBe("raw");
    expect(getCloudinaryResourceType("application/pdf")).toBe("raw");
    expect(getCloudinaryResourceType("image/png")).toBe("image");
    expect(getCloudinaryResourceType("image/tiff")).toBe("image");
    expect(getCloudinaryResourceType("image/svg+xml")).toBe("image");
  });

  it("accepts image files and permits other file types when enabled", async () => {
    const archive = new File(["test data"], "archive.zip", { type: "application/zip" });
    const image = new File(["image data"], "scan.tiff", { type: "image/tiff" });

    await expect(uploadToCloudinary(archive, "vendor-kyc")).rejects.toThrow(
      "Please select a valid image file",
    );
    await expect(
      uploadToCloudinary(archive, "vendor-kyc", undefined, { allowAnyFile: true }),
    ).resolves.toMatchObject({
      fileName: "archive.zip",
      mimeType: "application/zip",
      sizeBytes: archive.size,
    });
    await expect(
      uploadToCloudinary(image, "vendor-kyc", undefined, { convertToWebp: false }),
    ).resolves.toMatchObject({
      fileName: "scan.tiff",
      mimeType: "image/tiff",
      sizeBytes: image.size,
    });
  });
});
