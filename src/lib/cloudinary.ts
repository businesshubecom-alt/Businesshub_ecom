import axios from "axios";
import { apiPost, isMockApiMode } from "./api";

export interface CloudinarySignatureResponse {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  signature: string;
  folder: string;
}

export interface UploadedImage {
  url: string;
  publicId: string;
  fileName?: string;
  mimeType?: string;
  sizeBytes?: number;
}

export type CloudinaryResourceType = "image" | "raw";

export function getCloudinaryResourceType(mimeType: string): CloudinaryResourceType {
  return mimeType.startsWith("image/") ? "image" : "raw";
}

function readFileAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      typeof reader.result === "string"
        ? resolve(reader.result)
        : reject(new Error("Unable to read selected file"));
    reader.onerror = () => reject(new Error("Unable to read selected file"));
    reader.readAsDataURL(file);
  });
}

/**
 * Converts supported images to WebP before upload.
 * Skips non-images, GIFs (preserves animation), and non-browser environments.
 */
export async function convertImageToWebp(
  file: File,
  options?: { quality?: number; maxWidth?: number },
): Promise<File> {
  const quality = options?.quality ?? 0.82;
  const maxWidth = options?.maxWidth ?? 1200;

  if (
    typeof document === "undefined" ||
    !file.type.startsWith("image/") ||
    file.type === "image/gif" ||
    file.type === "image/svg+xml" ||
    (file.type === "image/webp" && file.size <= 350 * 1024)
  ) {
    return file;
  }

  try {
    const objectUrl = URL.createObjectURL(file);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error("Image decode failed"));
        el.src = objectUrl;
      });

      const scale = img.naturalWidth > maxWidth ? maxWidth / img.naturalWidth : 1;
      const width = Math.max(1, Math.round(img.naturalWidth * scale));
      const height = Math.max(1, Math.round(img.naturalHeight * scale));

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return file;

      ctx.drawImage(img, 0, 0, width, height);
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/webp", quality),
      );
      if (!blob || blob.size === 0) return file;

      const baseName = file.name.replace(/\.[^/.]+$/, "") || "image";
      return new File([blob], `${baseName}.webp`, {
        type: "image/webp",
        lastModified: Date.now(),
      });
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  } catch {
    return file;
  }
}

/**
 * Adds Cloudinary WebP + quality + width delivery transforms when applicable.
 */
export function getOptimizedImageUrl(url: string | null | undefined, width = 600): string {
  if (!url) return "";
  if (url.includes("res.cloudinary.com") && url.includes("/upload/")) {
    return url.replace("/upload/", `/upload/f_webp,q_auto,w_${width},c_limit/`);
  }
  return url;
}

/**
 * Uploads an image (auto-converted to WebP) or supported document directly to Cloudinary.
 * Cloudinary API secrets remain strictly on the backend.
 */
export async function uploadToCloudinary(
  file: File,
  folder: string,
  onProgress?: (percent: number) => void,
  options?: { allowAnyFile?: boolean; convertToWebp?: boolean },
): Promise<UploadedImage> {
  const isImage = file.type.startsWith("image/");
  if (!isImage && !options?.allowAnyFile) {
    throw new Error("Please select a valid image file (PNG, JPG, WebP).");
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error("File must be smaller than 5 MB.");
  }

  const processedFile =
    isImage && options?.convertToWebp !== false ? await convertImageToWebp(file) : file;

  if (isMockApiMode() || !process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME) {
    onProgress?.(35);
    const dataUrl = await readFileAsDataUrl(processedFile);
    onProgress?.(100);
    return {
      url: dataUrl,
      publicId: `mock/${folder}/${crypto.randomUUID()}`,
      fileName: file.name,
      mimeType: file.type,
      sizeBytes: file.size,
    };
  }

  const sigRes = await apiPost<{ success: boolean; data: CloudinarySignatureResponse }>(
    "/uploads/cloudinary-signature",
    { folder },
  );
  const sig = sigRes.data;
  const formData = new FormData();
  formData.append("file", processedFile);
  formData.append("api_key", sig.apiKey);
  formData.append("timestamp", String(sig.timestamp));
  formData.append("signature", sig.signature);
  formData.append("folder", sig.folder);

  const cloudName = sig.cloudName || process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const resourceType = getCloudinaryResourceType(file.type);
  try {
    const response = await axios.post<{ secure_url: string; public_id: string }>(
      `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`,
      formData,
      {
        onUploadProgress: (evt) => {
          if (evt.total) {
            onProgress?.(Math.round((evt.loaded * 100) / evt.total));
          }
        },
      },
    );

    return {
      url: response.data.secure_url,
      publicId: response.data.public_id,
      fileName: file.name,
      mimeType: file.type,
      sizeBytes: file.size,
    };
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const cloudErr = (error.response?.data as { error?: { message?: string } } | undefined)?.error?.message;
      if (cloudErr) throw new Error(`Cloudinary upload failed: ${cloudErr}`);
    }
    throw error;
  }
}

export async function deleteFromCloudinary(
  publicId: string,
  resourceType: CloudinaryResourceType = "image",
): Promise<void> {
  if (isMockApiMode() || publicId.startsWith("mock/")) return;
  await apiPost("/uploads/cloudinary-delete", { publicId, resourceType });
}
