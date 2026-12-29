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
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      typeof reader.result === "string"
        ? resolve(reader.result)
        : reject(new Error("Unable to read image file"));
    reader.onerror = () => reject(new Error("Unable to read image file"));
    reader.readAsDataURL(file);
  });
}

/**
 * Uploads an image directly to Cloudinary using a backend-generated signature.
 * Cloudinary API secrets remain strictly on the backend.
 */
export async function uploadToCloudinary(
  file: File,
  folder: string,
  onProgress?: (percent: number) => void,
  options?: { allowPdf?: boolean },
): Promise<UploadedImage> {
  const isImage = file.type.startsWith("image/");
  const isPdf = file.type === "application/pdf";
  if (!isImage && !(options?.allowPdf && isPdf)) {
    throw new Error(
      options?.allowPdf
        ? "Please select a valid image (PNG, JPG, WebP) or PDF file."
        : "Please select a valid image file (PNG, JPG, WebP).",
    );
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error("File must be smaller than 5 MB.");
  }

  if (isMockApiMode() || !process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME) {
    onProgress?.(35);
    const dataUrl = await readFileAsDataUrl(file);
    onProgress?.(100);
    return {
      url: dataUrl,
      publicId: `mock/${folder}/${crypto.randomUUID()}`,
    };
  }

  const sigRes = await apiPost<{ success: boolean; data: CloudinarySignatureResponse }>(
    "/uploads/cloudinary-signature",
    { folder },
  );
  const sig = sigRes.data;
  const formData = new FormData();
  formData.append("file", file);
  formData.append("api_key", sig.apiKey);
  formData.append("timestamp", String(sig.timestamp));
  formData.append("signature", sig.signature);
  formData.append("folder", sig.folder);

  const cloudName = sig.cloudName || process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const resourceType = isPdf ? "raw" : "image";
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
  };
}

export async function deleteFromCloudinary(publicId: string): Promise<void> {
  if (isMockApiMode() || publicId.startsWith("mock/")) return;
  await apiPost("/uploads/cloudinary-delete", { publicId });
}
