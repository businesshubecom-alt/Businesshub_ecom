"use client";

import { useState, type ChangeEvent } from "react";
import { FileText, ImagePlus, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  deleteFromCloudinary,
  getCloudinaryResourceType,
  uploadToCloudinary,
  type UploadedImage,
} from "@/lib/cloudinary";
import { errMsg } from "@/utils/format";
import { Progress } from "@/components/ui/progress";

export function CloudinaryUploader({
  folder,
  multiple = false,
  maxImages = 5,
  allowAnyFile = false,
  value,
  onChange,
  label = "Upload images",
}: {
  folder: string;
  multiple?: boolean;
  maxImages?: number;
  allowAnyFile?: boolean;
  value: UploadedImage[];
  onChange: (images: UploadedImage[]) => void;
  label?: string;
}) {
  const [progress, setProgress] = useState<number | null>(null);

  const handleFiles = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files ? Array.from(event.target.files) : [];
    if (!files.length) return;
    const allowed = multiple ? files.slice(0, Math.max(1, maxImages - value.length)) : files.slice(0, 1);

    try {
      const uploaded: UploadedImage[] = [];
      for (let i = 0; i < allowed.length; i++) {
        setProgress(10);
        const img = await uploadToCloudinary(allowed[i]!, folder, (pct) => setProgress(pct), {
          allowAnyFile,
        });
        uploaded.push(img);
      }
      onChange(multiple ? [...value, ...uploaded].slice(0, maxImages) : uploaded);
      toast.success(uploaded.length > 1 ? `${uploaded.length} files uploaded` : "File uploaded");
    } catch (error) {
      toast.error(errMsg(error));
    } finally {
      setProgress(null);
      event.target.value = "";
    }
  };

  const remove = async (img: UploadedImage) => {
    try {
      const resourceType = img.mimeType
        ? getCloudinaryResourceType(img.mimeType)
        : img.url.includes("/raw/upload/")
          ? "raw"
          : "image";
      await deleteFromCloudinary(img.publicId, resourceType);
      onChange(value.filter((item) => item.url !== img.url));
      toast.success("File removed");
    } catch (error) {
      toast.error(errMsg(error));
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-secondary/35 bg-muted/40 px-4 py-2.5 text-sm font-medium text-secondary transition hover:border-primary hover:bg-primary/5">
          {progress !== null ? <Loader2 className="size-4 animate-spin text-primary" /> : <ImagePlus className="size-4 text-primary" />}
          <span>{progress !== null ? `Uploading (${progress}%)…` : label}</span>
          <input
            type="file"
            accept={allowAnyFile ? undefined : "image/*"}
            multiple={multiple}
            className="hidden"
            disabled={progress !== null || (multiple && value.length >= maxImages)}
            onChange={(e) => void handleFiles(e)}
          />
        </label>
        {multiple ? (
          <span className="text-xs text-muted-foreground">
            {value.length} / {maxImages} files
          </span>
        ) : null}
      </div>

      {progress !== null ? <Progress value={progress} className="h-2 max-w-xs" /> : null}

      {value.length > 0 ? (
        <div className="flex flex-wrap gap-3">
          {value.map((img) => (
            <div key={img.url} className="group relative flex size-22 items-center justify-center overflow-hidden rounded-lg border bg-muted">
              {img.mimeType?.startsWith("image/") ? (
                <img src={img.url} alt={img.fileName ?? ""} className="size-full object-cover" />
              ) : (
                <a
                  href={img.url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex flex-col items-center gap-1 px-2 text-center text-xs text-secondary"
                >
                  <FileText className="size-6 text-primary" />
                  <span className="w-full truncate">{img.fileName ?? "Uploaded file"}</span>
                </a>
              )}
              <button
                type="button"
                aria-label="Remove image"
                onClick={() => void remove(img)}
                className="absolute top-1 right-1 flex size-6 items-center justify-center rounded-full bg-secondary/85 text-white opacity-90 transition hover:bg-destructive"
              >
                <Trash2 className="size-3.5" />
              </button>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
