import { toast } from "sonner";
import { encodeDemoProductImage } from "./demo-products";
import { getLocalDocumentDataUrl, saveLocalDocumentDataUrl } from "./local-store";

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      typeof reader.result === "string"
        ? resolve(reader.result)
        : reject(new Error("Could not read this file."));
    reader.onerror = () => reject(new Error("Could not read this file."));
    reader.readAsDataURL(file);
  });
}

/** Encodes an uploaded image locally and returns a data URL. */
export async function uploadImage(file: File, _userId: string, _folder: string) {
  return encodeDemoProductImage(file);
}

/** Stores a business document locally for the current session and returns its path. */
export async function uploadDocument(file: File, userId: string) {
  if (file.size > 10 * 1024 * 1024) throw new Error("Documents must be smaller than 10 MB");
  const safe = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const path = `${userId}/${crypto.randomUUID()}-${safe}`;
  const dataUrl = await readFileAsDataUrl(file);
  saveLocalDocumentDataUrl(path, dataUrl);
  return path;
}

export async function openDocument(path: string) {
  const dataUrl = getLocalDocumentDataUrl(path);
  if (!dataUrl) {
    toast.info(`Preview document: ${path.split("/").pop() ?? path}`);
    return;
  }
  window.open(dataUrl, "_blank", "noopener");
}
