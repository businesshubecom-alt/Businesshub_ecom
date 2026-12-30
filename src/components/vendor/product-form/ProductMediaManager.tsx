"use client";

import dynamic from "next/dynamic";
import { ArrowLeft, ArrowRight, Star, Trash2, Video } from "lucide-react";
import type { UploadedImage } from "@/lib/cloudinary";
import type { ProductImageAsset, ProductVideoAsset } from "@/types";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const CloudinaryUploader = dynamic(
  () => import("@/components/common/CloudinaryUploader").then((m) => m.CloudinaryUploader),
  { ssr: false },
);

export function ProductMediaManager({
  featuredImage,
  onFeaturedChange,
  gallery,
  onGalleryChange,
  video,
  onVideoChange,
}: {
  featuredImage: UploadedImage | null;
  onFeaturedChange: (img: UploadedImage | null) => void;
  gallery: ProductImageAsset[];
  onGalleryChange: (assets: ProductImageAsset[]) => void;
  video: ProductVideoAsset | null;
  onVideoChange: (v: ProductVideoAsset | null) => void;
}) {
  const move = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= gallery.length) return;
    const next = [...gallery];
    const [item] = next.splice(idx, 1);
    next.splice(target, 0, item!);
    onGalleryChange(next.map((a, i) => ({ ...a, sortOrder: i })));
  };

  const setAsFeatured = (asset: ProductImageAsset) => {
    onFeaturedChange({ url: asset.url, publicId: asset.publicId });
    onGalleryChange(gallery.map((a) => ({ ...a, isFeatured: a.id === asset.id })));
  };

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <Label>
          Featured Image <span className="text-destructive">*</span>
        </Label>
        <CloudinaryUploader
          folder="products"
          multiple={false}
          maxImages={1}
          label="Upload featured image (WebP)"
          value={featuredImage ? [featuredImage] : []}
          onChange={(imgs) => onFeaturedChange(imgs[0] ?? null)}
        />
      </div>

      <div className="space-y-2">
        <Label>Additional Product Images</Label>
        <CloudinaryUploader
          folder="products"
          multiple
          maxImages={8}
          label="Add more product images"
          value={gallery.map((g) => ({ url: g.url, publicId: g.publicId }))}
          onChange={(imgs) => {
            const next: ProductImageAsset[] = imgs.map((img, idx) => {
              const existing = gallery.find((g) => g.url === img.url);
              return (
                existing ?? {
                  id: `img-${Date.now()}-${idx}`,
                  url: img.url,
                  publicId: img.publicId,
                  sortOrder: idx,
                  isFeatured: false,
                }
              );
            });
            onGalleryChange(next);
          }}
        />
        {gallery.length > 0 ? (
          <div className="flex flex-wrap gap-3 pt-1">
            {gallery.map((asset, idx) => (
              <div
                key={asset.id}
                className="flex items-center gap-1 rounded-lg border bg-muted/30 p-1.5 text-[11px]"
              >
                <img src={asset.url} alt="" className="size-8 rounded object-cover" />
                <button
                  type="button"
                  title="Move left"
                  onClick={() => move(idx, -1)}
                  disabled={idx === 0}
                  className="rounded p-1 hover:bg-muted disabled:opacity-40"
                >
                  <ArrowLeft className="size-3" />
                </button>
                <button
                  type="button"
                  title="Move right"
                  onClick={() => move(idx, 1)}
                  disabled={idx === gallery.length - 1}
                  className="rounded p-1 hover:bg-muted disabled:opacity-40"
                >
                  <ArrowRight className="size-3" />
                </button>
                <button
                  type="button"
                  title="Set as featured"
                  onClick={() => setAsFeatured(asset)}
                  className={`rounded p-1 hover:bg-muted ${
                    asset.url === featuredImage?.url ? "text-amber-500" : "text-muted-foreground"
                  }`}
                >
                  <Star className="size-3" />
                </button>
                <button
                  type="button"
                  title="Remove"
                  onClick={() => onGalleryChange(gallery.filter((g) => g.id !== asset.id))}
                  className="rounded p-1 text-destructive hover:bg-muted"
                >
                  <Trash2 className="size-3" />
                </button>
              </div>
            ))}
          </div>
        ) : null}
      </div>

      <div className="space-y-2">
        <Label className="flex items-center gap-1.5">
          <Video className="size-3.5 text-primary" /> Product Video URL (optional)
        </Label>
        <Input
          value={video?.url ?? ""}
          onChange={(e) =>
            onVideoChange(e.target.value.trim() ? { url: e.target.value.trim(), publicId: "" } : null)
          }
          placeholder="https://res.cloudinary.com/.../video.mp4 or YouTube URL"
        />
      </div>
    </div>
  );
}
