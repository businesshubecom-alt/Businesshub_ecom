import { isMockApiMode } from "./api";

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set(["image/png", "image/jpeg", "image/webp", "image/gif"]);

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      typeof reader.result === "string"
        ? resolve(reader.result)
        : reject(new Error("Could not read image file."));
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.readAsDataURL(file);
  });
}

async function compressToDataUrl(file: File, maxWidth = 1400): Promise<string> {
  if (file.type === "image/gif") return readAsDataUrl(file);
  const raw = await readAsDataUrl(file);
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const scale = img.width > maxWidth ? maxWidth / img.width : 1;
      const width = Math.max(1, Math.round(img.width * scale));
      const height = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(raw);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      const outputType = file.type === "image/png" ? "image/png" : "image/jpeg";
      resolve(canvas.toDataURL(outputType, 0.82));
    };
    img.onerror = () => resolve(raw);
    img.src = raw;
  });
}

/**
 * Validates and uploads a banner image picked from the user's computer.
 * - Live mode: saves the file under /public/uploads/banners via the admin API route.
 * - Mock mode: converts & resizes to a data URL so previews persist in sessionStorage.
 */
export async function uploadBannerImage(file: File): Promise<string> {
  if (!ALLOWED_MIME_TYPES.has(file.type.toLowerCase())) {
    throw new Error("Please select a PNG, JPG, WebP, or GIF image.");
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new Error("Image must be smaller than 5 MB.");
  }

  if (isMockApiMode()) {
    return compressToDataUrl(file);
  }

  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch("/api/v1/admin/banners/upload", {
    method: "POST",
    body: formData,
    credentials: "include",
  });

  const payload = (await response.json()) as {
    success?: boolean;
    message?: string;
    data?: { url: string };
  };

  if (!response.ok || !payload.success || !payload.data?.url) {
    throw new Error(payload.message ?? "Failed to upload image.");
  }

  return payload.data.url;
}
