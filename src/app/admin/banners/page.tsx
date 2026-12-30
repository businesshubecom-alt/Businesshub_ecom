"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowRight,
  ExternalLink,
  Image as ImageIcon,
  Loader2,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { toast } from "sonner";
import type { z } from "zod";
import { adminService } from "@/services/admin.service";
import { AD_BANNER_THEMES } from "@/lib/banner-themes";
import { uploadBannerImage } from "@/lib/banner-upload";
import { cn } from "@/lib/utils";
import { errMsg } from "@/utils/format";
import { adBannerSchema, promoBannerSchema } from "@/validations/schemas";
import type { AdBannerTheme, AdvertisementBanner, PromoBanner } from "@/types";
import { EmptyState, LoadingSkeleton, PageHeader } from "@/components/common/States";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";

type HeroFormValues = z.input<typeof promoBannerSchema>;
type AdFormValues = z.input<typeof adBannerSchema>;

function BannerImagePicker({
  value,
  optional = false,
  uploading,
  error,
  onSelectFile,
  onClear,
}: {
  value: string;
  optional?: boolean;
  uploading: boolean;
  error?: string | undefined;
  onSelectFile: (file: File) => void;
  onClear: () => void;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (file) onSelectFile(file);
  };

  return (
    <div className="space-y-1.5">
      <Label>
        Banner Image{" "}
        {optional ? <span className="text-xs font-normal text-muted-foreground">(optional)</span> : null}
      </Label>
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        onChange={handleChange}
        className="sr-only"
      />

      {value ? (
        <div className="flex items-center gap-3 rounded-lg border border-input bg-card p-2.5">
          <div className="size-16 shrink-0 overflow-hidden rounded-md bg-muted ring-1 ring-border">
            <img src={value} alt="Selected banner image" className="size-full object-cover" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-secondary">Image selected</p>
            <p className="truncate text-xs text-muted-foreground">
              {value.startsWith("data:") ? "Loaded from your device" : value}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={uploading}
              onClick={() => inputRef.current?.click()}
            >
              {uploading ? <Loader2 className="size-3.5 animate-spin" /> : <Upload className="size-3.5" />}
              Change
            </Button>
            <Button
              type="button"
              size="icon"
              variant="outline"
              className="size-8 text-muted-foreground hover:text-destructive"
              aria-label="Remove image"
              disabled={uploading}
              onClick={onClear}
            >
              <X className="size-4" />
            </Button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
          className="flex w-full cursor-pointer flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-input bg-card/70 px-4 py-5 text-center transition-colors hover:border-primary/60 hover:bg-card disabled:cursor-not-allowed disabled:opacity-60"
        >
          <span className="flex size-9 items-center justify-center rounded-full bg-primary/10 text-primary">
            {uploading ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />}
          </span>
          <span className="text-sm font-semibold text-secondary">
            {uploading ? "Uploading image..." : "Choose image from folder"}
          </span>
          <span className="text-xs text-muted-foreground">PNG, JPG, WebP, or GIF (max 5 MB)</span>
        </button>
      )}

      {error ? <p className="text-xs text-destructive">{error}</p> : null}
    </div>
  );
}

export default function AdminBannersPage() {
  const [heroBanners, setHeroBanners] = useState<PromoBanner[]>([]);
  const [adBanners, setAdBanners] = useState<AdvertisementBanner[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"ads" | "hero">("ads");

  const [adDialogOpen, setAdDialogOpen] = useState(false);
  const [editingAd, setEditingAd] = useState<AdvertisementBanner | null>(null);

  const [heroDialogOpen, setHeroDialogOpen] = useState(false);
  const [editingHero, setEditingHero] = useState<PromoBanner | null>(null);
  const [uploadingAdImage, setUploadingAdImage] = useState(false);
  const [uploadingHeroImage, setUploadingHeroImage] = useState(false);

  const adForm = useForm<AdFormValues>({
    resolver: zodResolver(adBannerSchema),
    defaultValues: {
      badge: "",
      title: "",
      description: "",
      ctaLabel: "Shop Now",
      ctaHref: "/products",
      imageUrl: "",
      theme: "navy",
      sortOrder: 1,
      isActive: true,
    },
  });

  const heroForm = useForm<HeroFormValues>({
    resolver: zodResolver(promoBannerSchema),
    defaultValues: {
      eyebrow: "",
      title: "",
      subtitle: "",
      ctaLabel: "Browse Catalogue",
      ctaHref: "/products",
      imageUrl: "",
      sortOrder: 1,
      isActive: true,
    },
  });

  const load = async () => {
    setLoading(true);
    try {
      const data = await adminService.listBanners();
      setHeroBanners(data.heroBanners);
      setAdBanners(data.adBanners);
    } catch (error) {
      toast.error(errMsg(error));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const openCreateAd = () => {
    setEditingAd(null);
    adForm.reset({
      badge: "Sponsored",
      title: "",
      description: "",
      ctaLabel: "Explore Deals",
      ctaHref: "/products",
      imageUrl: "",
      theme: "navy",
      sortOrder: adBanners.length + 1,
      isActive: true,
    });
    setAdDialogOpen(true);
  };

  const openEditAd = (banner: AdvertisementBanner) => {
    setEditingAd(banner);
    adForm.reset({
      badge: banner.badge,
      title: banner.title,
      description: banner.description,
      ctaLabel: banner.ctaLabel,
      ctaHref: banner.ctaHref,
      imageUrl: banner.imageUrl,
      theme: banner.theme,
      sortOrder: banner.sortOrder,
      isActive: banner.isActive,
    });
    setAdDialogOpen(true);
  };

  const submitAd = async (values: AdFormValues) => {
    try {
      const payload = adBannerSchema.parse(values);
      if (editingAd) {
        await adminService.updateAdBanner(editingAd.id, payload);
        toast.success("Advertisement banner updated");
      } else {
        await adminService.createAdBanner(payload);
        toast.success("Advertisement banner created");
      }
      setAdDialogOpen(false);
      await load();
    } catch (error) {
      toast.error(errMsg(error));
    }
  };

  const toggleAdActive = async (banner: AdvertisementBanner) => {
    try {
      await adminService.updateAdBanner(banner.id, { isActive: !banner.isActive });
      toast.success(banner.isActive ? "Advertisement hidden" : "Advertisement published");
      await load();
    } catch (error) {
      toast.error(errMsg(error));
    }
  };

  const deleteAd = async (banner: AdvertisementBanner) => {
    try {
      await adminService.deleteAdBanner(banner.id);
      toast.success("Advertisement deleted");
      await load();
    } catch (error) {
      toast.error(errMsg(error));
    }
  };

  const openCreateHero = () => {
    setEditingHero(null);
    heroForm.reset({
      eyebrow: "",
      title: "",
      subtitle: "",
      ctaLabel: "Browse Catalogue",
      ctaHref: "/products",
      imageUrl: "",
      sortOrder: heroBanners.length + 1,
      isActive: true,
    });
    setHeroDialogOpen(true);
  };

  const openEditHero = (banner: PromoBanner) => {
    setEditingHero(banner);
    heroForm.reset({
      eyebrow: banner.eyebrow,
      title: banner.title,
      subtitle: banner.subtitle,
      ctaLabel: banner.ctaLabel,
      ctaHref: banner.ctaHref,
      imageUrl: banner.imageUrl,
      sortOrder: banner.sortOrder ?? 1,
      isActive: banner.isActive ?? true,
    });
    setHeroDialogOpen(true);
  };

  const submitHero = async (values: HeroFormValues) => {
    try {
      const payload = promoBannerSchema.parse(values);
      if (editingHero) {
        await adminService.updateHeroBanner(editingHero.id, payload);
        toast.success("Hero banner updated");
      } else {
        await adminService.createHeroBanner(payload);
        toast.success("Hero banner created");
      }
      setHeroDialogOpen(false);
      await load();
    } catch (error) {
      toast.error(errMsg(error));
    }
  };

  const toggleHeroActive = async (banner: PromoBanner) => {
    const next = !(banner.isActive ?? true);
    try {
      await adminService.updateHeroBanner(banner.id, { isActive: next });
      toast.success(next ? "Hero banner published" : "Hero banner hidden");
      await load();
    } catch (error) {
      toast.error(errMsg(error));
    }
  };

  const deleteHero = async (banner: PromoBanner) => {
    try {
      await adminService.deleteHeroBanner(banner.id);
      toast.success("Hero banner deleted");
      await load();
    } catch (error) {
      toast.error(errMsg(error));
    }
  };

  const watchedAdTheme = (adForm.watch("theme") ?? "navy") as AdBannerTheme;
  const watchedAdImage = adForm.watch("imageUrl") ?? "";
  const watchedHeroImage = heroForm.watch("imageUrl") ?? "";
  const previewTheme = AD_BANNER_THEMES[watchedAdTheme] ?? AD_BANNER_THEMES.navy;

  const handleAdImageSelect = async (file: File) => {
    setUploadingAdImage(true);
    try {
      const url = await uploadBannerImage(file);
      adForm.setValue("imageUrl", url, { shouldValidate: true, shouldDirty: true });
      toast.success("Image loaded");
    } catch (error) {
      toast.error(errMsg(error));
    } finally {
      setUploadingAdImage(false);
    }
  };

  const handleHeroImageSelect = async (file: File) => {
    setUploadingHeroImage(true);
    try {
      const url = await uploadBannerImage(file);
      heroForm.setValue("imageUrl", url, { shouldValidate: true, shouldDirty: true });
      toast.success("Image loaded");
    } catch (error) {
      toast.error(errMsg(error));
    } finally {
      setUploadingHeroImage(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Banners & Advertisements"
        description="Create, edit, reorder, and publish storefront hero carousel slides and advertisement banners"
        actions={
          <Button onClick={tab === "ads" ? openCreateAd : openCreateHero}>
            <Plus className="size-4" />
            {tab === "ads" ? "Add Advertisement" : "Add Hero Banner"}
          </Button>
        }
      />

      <Tabs value={tab} onValueChange={(v) => setTab(v as "ads" | "hero")}>
        <TabsList>
          <TabsTrigger value="ads">Advertisement Banners ({adBanners.length})</TabsTrigger>
          <TabsTrigger value="hero">Hero Carousel ({heroBanners.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="ads" className="mt-5">
          {loading ? (
            <LoadingSkeleton rows={3} />
          ) : adBanners.length === 0 ? (
            <EmptyState
              icon={Sparkles}
              title="No advertisement banners yet"
              description="Add promotional ad cards to feature deals right beneath the storefront hero section."
              action={<Button onClick={openCreateAd}>Add Advertisement</Button>}
            />
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {adBanners.map((ad) => {
                const theme = AD_BANNER_THEMES[ad.theme] ?? AD_BANNER_THEMES.navy;
                return (
                  <div
                    key={ad.id}
                    className={cn(
                      "flex flex-col overflow-hidden rounded-xl border bg-card shadow-card transition-opacity",
                      !ad.isActive && "opacity-70",
                    )}
                  >
                    <div className={cn("relative flex items-center gap-4 p-5", theme.surfaceClass)}>
                      <div className="min-w-0 flex-1">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold tracking-wider uppercase",
                            theme.badgeClass,
                          )}
                        >
                          <Sparkles className="size-2.5" aria-hidden="true" />
                          {ad.badge}
                        </span>
                        <h3 className="mt-2 truncate text-lg font-extrabold text-white">{ad.title}</h3>
                        <p className="mt-1 line-clamp-2 text-xs text-blush/90">{ad.description}</p>
                        <span
                          className={cn(
                            "mt-3 inline-flex items-center gap-1 rounded-md px-3 py-1.5 text-xs font-bold",
                            theme.ctaClass,
                          )}
                        >
                          {ad.ctaLabel}
                          <ArrowRight className="size-3" aria-hidden="true" />
                        </span>
                      </div>
                      {ad.imageUrl ? (
                        <div className="size-24 shrink-0 overflow-hidden rounded-lg bg-white/10 ring-1 ring-white/25">
                          <img src={ad.imageUrl} alt={ad.title} className="size-full object-cover" />
                        </div>
                      ) : (
                        <div className="flex size-24 shrink-0 items-center justify-center rounded-lg bg-white/10 text-white/60 ring-1 ring-white/20">
                          <ImageIcon className="size-6" aria-hidden="true" />
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3 text-xs">
                      <div className="min-w-0 space-y-0.5">
                        <p className="flex items-center gap-1.5 font-medium text-secondary">
                          <span>Order #{ad.sortOrder}</span>
                          <span>·</span>
                          <span>{theme.label}</span>
                        </p>
                        <p className="flex items-center gap-1 truncate text-muted-foreground">
                          <ExternalLink className="size-3 shrink-0" aria-hidden="true" />
                          <span className="truncate">{ad.ctaHref}</span>
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <label className="flex cursor-pointer items-center gap-1.5 text-xs font-medium text-secondary">
                          <Switch
                            checked={ad.isActive}
                            onCheckedChange={() => void toggleAdActive(ad)}
                            aria-label={`Toggle ${ad.title}`}
                          />
                          <span>{ad.isActive ? "Live" : "Hidden"}</span>
                        </label>
                        <Button size="sm" variant="outline" onClick={() => openEditAd(ad)}>
                          <Pencil className="size-3.5" /> Edit
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                          onClick={() => void deleteAd(ad)}
                          aria-label={`Delete ${ad.title}`}
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </TabsContent>

        <TabsContent value="hero" className="mt-5">
          {loading ? (
            <LoadingSkeleton rows={3} />
          ) : heroBanners.length === 0 ? (
            <EmptyState
              icon={ImageIcon}
              title="No hero banners yet"
              description="Add slides for the homepage hero carousel."
              action={<Button onClick={openCreateHero}>Add Hero Banner</Button>}
            />
          ) : (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              {heroBanners.map((b) => {
                const isActive = b.isActive ?? true;
                return (
                  <div
                    key={b.id}
                    className={cn(
                      "flex flex-col overflow-hidden rounded-xl border bg-card shadow-card transition-opacity",
                      !isActive && "opacity-70",
                    )}
                  >
                    <div className="relative flex items-center gap-4 bg-linear-to-br from-[#010313] via-[#0B1931] to-[#1E3C65] p-5 text-white">
                      <div className="min-w-0 flex-1">
                        <p className="inline-flex items-center gap-1.5 text-[10px] font-semibold tracking-wider text-blush uppercase">
                          <span className="size-1.5 rounded-full bg-crimson" aria-hidden="true" />
                          {b.eyebrow}
                        </p>
                        <h3 className="mt-1.5 line-clamp-2 text-lg font-extrabold text-white">{b.title}</h3>
                        <p className="mt-1 line-clamp-2 text-xs text-blush/85">{b.subtitle}</p>
                        <span className="mt-3 inline-flex rounded-md bg-crimson px-3 py-1.5 text-xs font-bold text-white">
                          {b.ctaLabel}
                        </span>
                      </div>
                      <div className="aspect-[4/3] w-28 shrink-0 overflow-hidden rounded-lg bg-white/10 ring-1 ring-white/25">
                        <img src={b.imageUrl} alt={b.title} className="size-full object-cover" />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3 text-xs">
                      <div className="min-w-0 space-y-0.5">
                        <p className="font-medium text-secondary">Order #{b.sortOrder ?? 1}</p>
                        <p className="flex items-center gap-1 truncate text-muted-foreground">
                          <ExternalLink className="size-3 shrink-0" aria-hidden="true" />
                          <span className="truncate">{b.ctaHref}</span>
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <label className="flex cursor-pointer items-center gap-1.5 text-xs font-medium text-secondary">
                          <Switch
                            checked={isActive}
                            onCheckedChange={() => void toggleHeroActive(b)}
                            aria-label={`Toggle ${b.title}`}
                          />
                          <span>{isActive ? "Live" : "Hidden"}</span>
                        </label>
                        <Button size="sm" variant="outline" onClick={() => openEditHero(b)}>
                          <Pencil className="size-3.5" /> Edit
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                          onClick={() => void deleteHero(b)}
                          aria-label={`Delete ${b.title}`}
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Advertisement Create/Edit Dialog */}
      <Dialog open={adDialogOpen} onOpenChange={setAdDialogOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{editingAd ? "Edit Advertisement Banner" : "Create Advertisement Banner"}</DialogTitle>
          </DialogHeader>

          {/* Live Preview */}
          <div className={cn("flex items-center gap-4 rounded-xl p-4", previewTheme.surfaceClass)}>
            <div className="min-w-0 flex-1">
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold tracking-wider uppercase",
                  previewTheme.badgeClass,
                )}
              >
                <Sparkles className="size-2.5" aria-hidden="true" />
                {adForm.watch("badge") || "Sponsored"}
              </span>
              <p className="mt-2 truncate text-base font-extrabold text-white">
                {adForm.watch("title") || "Your advertisement headline"}
              </p>
              <p className="mt-0.5 line-clamp-2 text-xs text-blush/90">
                {adForm.watch("description") || "Short description shown beneath the headline."}
              </p>
              <span
                className={cn(
                  "mt-2.5 inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-bold",
                  previewTheme.ctaClass,
                )}
              >
                {adForm.watch("ctaLabel") || "Shop Now"}
                <ArrowRight className="size-3" aria-hidden="true" />
              </span>
            </div>
            {watchedAdImage ? (
              <div className="size-20 shrink-0 overflow-hidden rounded-lg bg-white/10 ring-1 ring-white/25">
                <img src={watchedAdImage} alt="Preview" className="size-full object-cover" />
              </div>
            ) : null}
          </div>

          <form onSubmit={(e) => void adForm.handleSubmit(submitAd)(e)} className="space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label>Badge Label</Label>
                <Input {...adForm.register("badge")} placeholder="Sponsored · Electronics" />
                {adForm.formState.errors.badge ? (
                  <p className="text-xs text-destructive">{adForm.formState.errors.badge.message}</p>
                ) : null}
              </div>
              <div className="space-y-1">
                <Label>Card Theme</Label>
                <Select
                  value={watchedAdTheme}
                  onValueChange={(v) => adForm.setValue("theme", v as AdBannerTheme)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(Object.keys(AD_BANNER_THEMES) as AdBannerTheme[]).map((key) => (
                      <SelectItem key={key} value={key}>
                        {AD_BANNER_THEMES[key].label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1">
              <Label>Headline</Label>
              <Input {...adForm.register("title")} placeholder="Upgrade Your Daily Tech Setup" />
              {adForm.formState.errors.title ? (
                <p className="text-xs text-destructive">{adForm.formState.errors.title.message}</p>
              ) : null}
            </div>

            <div className="space-y-1">
              <Label>Description</Label>
              <Textarea rows={2} {...adForm.register("description")} placeholder="Short promotional copy..." />
              {adForm.formState.errors.description ? (
                <p className="text-xs text-destructive">{adForm.formState.errors.description.message}</p>
              ) : null}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label>Button Label</Label>
                <Input {...adForm.register("ctaLabel")} placeholder="Shop Electronics" />
                {adForm.formState.errors.ctaLabel ? (
                  <p className="text-xs text-destructive">{adForm.formState.errors.ctaLabel.message}</p>
                ) : null}
              </div>
              <div className="space-y-1">
                <Label>Destination Link</Label>
                <Input {...adForm.register("ctaHref")} placeholder="/products?category=electronics" />
                {adForm.formState.errors.ctaHref ? (
                  <p className="text-xs text-destructive">{adForm.formState.errors.ctaHref.message}</p>
                ) : null}
              </div>
            </div>

            <BannerImagePicker
              value={watchedAdImage}
              optional
              uploading={uploadingAdImage}
              error={adForm.formState.errors.imageUrl?.message}
              onSelectFile={(file) => void handleAdImageSelect(file)}
              onClear={() => adForm.setValue("imageUrl", "", { shouldValidate: true, shouldDirty: true })}
            />

            <div className="grid grid-cols-1 items-center gap-3 sm:grid-cols-[1fr_120px]">
              <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-secondary">
                <Switch
                  checked={adForm.watch("isActive") ?? true}
                  onCheckedChange={(checked) => adForm.setValue("isActive", checked)}
                />
                <span>Publish immediately on homepage</span>
              </label>
              <div className="space-y-1">
                <Label>Display Order</Label>
                <Input type="number" min="1" {...adForm.register("sortOrder")} />
              </div>
            </div>

            <Button
              type="submit"
              className="w-full"
              disabled={adForm.formState.isSubmitting || uploadingAdImage}
            >
              {adForm.formState.isSubmitting
                ? "Saving..."
                : editingAd
                  ? "Save Changes"
                  : "Create Advertisement"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* Hero Banner Create/Edit Dialog */}
      <Dialog open={heroDialogOpen} onOpenChange={setHeroDialogOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{editingHero ? "Edit Hero Banner" : "Create Hero Banner"}</DialogTitle>
          </DialogHeader>

          <form onSubmit={(e) => void heroForm.handleSubmit(submitHero)(e)} className="space-y-3">
            <div className="space-y-1">
              <Label>Eyebrow Label</Label>
              <Input {...heroForm.register("eyebrow")} placeholder="Multi-Vendor Marketplace" />
              {heroForm.formState.errors.eyebrow ? (
                <p className="text-xs text-destructive">{heroForm.formState.errors.eyebrow.message}</p>
              ) : null}
            </div>

            <div className="space-y-1">
              <Label>Headline</Label>
              <Input {...heroForm.register("title")} placeholder="Compare verified vendors on every product" />
              {heroForm.formState.errors.title ? (
                <p className="text-xs text-destructive">{heroForm.formState.errors.title.message}</p>
              ) : null}
            </div>

            <div className="space-y-1">
              <Label>Subtitle</Label>
              <Textarea rows={2} {...heroForm.register("subtitle")} placeholder="Supporting hero copy..." />
              {heroForm.formState.errors.subtitle ? (
                <p className="text-xs text-destructive">{heroForm.formState.errors.subtitle.message}</p>
              ) : null}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label>Button Label</Label>
                <Input {...heroForm.register("ctaLabel")} placeholder="Browse Catalogue" />
                {heroForm.formState.errors.ctaLabel ? (
                  <p className="text-xs text-destructive">{heroForm.formState.errors.ctaLabel.message}</p>
                ) : null}
              </div>
              <div className="space-y-1">
                <Label>Destination Link</Label>
                <Input {...heroForm.register("ctaHref")} placeholder="/products" />
                {heroForm.formState.errors.ctaHref ? (
                  <p className="text-xs text-destructive">{heroForm.formState.errors.ctaHref.message}</p>
                ) : null}
              </div>
            </div>

            <BannerImagePicker
              value={watchedHeroImage}
              uploading={uploadingHeroImage}
              error={heroForm.formState.errors.imageUrl?.message}
              onSelectFile={(file) => void handleHeroImageSelect(file)}
              onClear={() => heroForm.setValue("imageUrl", "", { shouldValidate: true, shouldDirty: true })}
            />

            <div className="grid grid-cols-1 items-center gap-3 sm:grid-cols-[1fr_120px]">
              <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-secondary">
                <Switch
                  checked={heroForm.watch("isActive") ?? true}
                  onCheckedChange={(checked) => heroForm.setValue("isActive", checked)}
                />
                <span>Publish in homepage carousel</span>
              </label>
              <div className="space-y-1">
                <Label>Display Order</Label>
                <Input type="number" min="1" {...heroForm.register("sortOrder")} />
              </div>
            </div>

            <Button
              type="submit"
              className="w-full"
              disabled={heroForm.formState.isSubmitting || uploadingHeroImage}
            >
              {heroForm.formState.isSubmitting
                ? "Saving..."
                : editingHero
                  ? "Save Changes"
                  : "Create Hero Banner"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
