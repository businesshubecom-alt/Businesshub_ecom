"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useDebounce } from "@/hooks";
import { slugifyCategory } from "@/lib/category-helpers";
import type { UploadedImage } from "@/lib/cloudinary";
import { categoryService } from "@/services/category.service";
import type { Category, CategoryAttribute, CategoryAttributeType } from "@/types";
import { errMsg } from "@/utils/format";
import { CloudinaryUploader } from "@/components/common/CloudinaryUploader";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

interface DraftAttribute extends CategoryAttribute {
  optionsText: string;
}

export function CategoryFormModal({
  open,
  onOpenChange,
  editing,
  allCategories,
  defaultParentId,
  requireParent = false,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing: Category | null;
  allCategories: Category[];
  defaultParentId?: string | null;
  requireParent?: boolean;
  onSaved: () => Promise<void>;
}) {
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
  const [parentCategory, setParentCategory] = useState<string>("__none__");
  const [description, setDescription] = useState("");
  const [displayOrder, setDisplayOrder] = useState("0");
  const [isActive, setIsActive] = useState(true);
  const [images, setImages] = useState<UploadedImage[]>([]);
  const [attributes, setAttributes] = useState<DraftAttribute[]>([]);
  const [saving, setSaving] = useState(false);

  const debouncedName = useDebounce(name, 200);

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setName(editing.name);
      setSlug(editing.slug);
      setSlugManuallyEdited(true);
      setParentCategory(editing.parentCategory ?? "__none__");
      setDescription(editing.description ?? "");
      setDisplayOrder(String(editing.displayOrder ?? 0));
      setIsActive(editing.isActive !== false);
      const img = editing.image || editing.imageUrl || "";
      setImages(img ? [{ url: img, publicId: `existing-${editing.id}` }] : []);
      setAttributes(
        (editing.attributes ?? []).map((a) => ({
          ...a,
          optionsText: (a.options ?? []).join(", "),
        })),
      );
    } else {
      setName("");
      setSlug("");
      setSlugManuallyEdited(false);
      setParentCategory(defaultParentId ?? "__none__");
      setDescription("");
      setDisplayOrder("0");
      setIsActive(true);
      setImages([]);
      setAttributes([]);
    }
  }, [open, editing, defaultParentId]);

  useEffect(() => {
    if (!slugManuallyEdited && debouncedName.trim()) {
      setSlug(slugifyCategory(debouncedName));
    }
  }, [debouncedName, slugManuallyEdited]);

  const addAttribute = () => {
    setAttributes((prev) => [
      ...prev,
      { name: "", label: "", type: "text", required: false, options: [], optionsText: "" },
    ]);
  };

  const updateAttr = (idx: number, patch: Partial<DraftAttribute>) => {
    setAttributes((prev) => prev.map((item, i) => (i === idx ? { ...item, ...patch } : item)));
  };

  const removeAttr = (idx: number) => {
    setAttributes((prev) => prev.filter((_, i) => i !== idx));
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Category name is required");
      return;
    }

    if (requireParent && !editing && parentCategory === "__none__") {
      toast.error("Please select a parent category for the subcategory.");
      return;
    }

    const formattedAttrs: CategoryAttribute[] = [];
    for (const a of attributes) {
      const key = (a.name || a.label).trim().toLowerCase().replace(/[^a-z0-9_]+/g, "_");
      const label = a.label.trim() || a.name.trim();
      if (!key || !label) continue;
      const options =
        a.type === "select"
          ? a.optionsText
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean)
          : [];
      formattedAttrs.push({
        name: key,
        label,
        type: a.type,
        required: a.required,
        options,
      });
    }

    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        slug: slug.trim() || slugifyCategory(name),
        parentCategory: parentCategory === "__none__" ? null : parentCategory,
        description: description.trim(),
        displayOrder: Number(displayOrder) || 0,
        isActive,
        image: images[0]?.url ?? "",
        attributes: formattedAttrs,
      };
      if (editing) {
        await categoryService.updateCategory(editing.id, payload);
        toast.success("Category updated");
      } else {
        await categoryService.createCategory(payload);
        toast.success("Category created");
      }
      onOpenChange(false);
      await onSaved();
    } catch (error) {
      toast.error(errMsg(error));
    } finally {
      setSaving(false);
    }
  };

  const availableParents = allCategories.filter((c) => c.id !== editing?.id);
  const isSubcategory = requireParent || Boolean(editing?.parentCategory) || parentCategory !== "__none__";
  const entityLabel = isSubcategory ? "Subcategory" : "Category";
  const entityLower = entityLabel.toLowerCase();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {editing
              ? `Edit ${editing.parentCategory ? "Subcategory" : "Category"}: ${editing.name}`
              : requireParent
                ? "Create Subcategory"
                : "Create Category / Subcategory"}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={(e) => void onSubmit(e)} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="cat-name">{entityLabel} Name</Label>
              <Input
                id="cat-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={isSubcategory ? "e.g. Headphones" : "e.g. Electronics"}
                required
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="cat-slug">Slug</Label>
              <Input
                id="cat-slug"
                value={slug}
                onChange={(e) => {
                  setSlugManuallyEdited(true);
                  setSlug(e.target.value.toLowerCase());
                }}
                placeholder="auto-generated-slug"
              />
            </div>
            <div className="space-y-1">
              <Label>Parent Category</Label>
              <Select value={parentCategory} onValueChange={setParentCategory}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">None (Root Category)</SelectItem>
                  {availableParents.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>
                      {cat.parentCategory ? `↳ ${cat.name}` : cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="cat-order">Display Order</Label>
              <Input
                id="cat-order"
                type="number"
                min={0}
                value={displayOrder}
                onChange={(e) => setDisplayOrder(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1">
            <Label htmlFor="cat-desc">Description</Label>
            <Textarea
              id="cat-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={`Short description shown on ${entityLower} pages...`}
            />
          </div>

          <div className="space-y-1.5">
            <Label>{entityLabel} Image (auto-converted to WebP)</Label>
            <CloudinaryUploader
              folder="vendor-store"
              maxImages={1}
              value={images}
              onChange={setImages}
              label={`Upload ${entityLower} image`}
            />
          </div>

          <div className="flex items-center gap-2">
            <Checkbox
              id="cat-active"
              checked={isActive}
              onCheckedChange={(checked) => setIsActive(Boolean(checked))}
            />
            <Label htmlFor="cat-active">Active (visible to Vendors and Customers)</Label>
          </div>

          <div className="space-y-3 border-t pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-secondary">{entityLabel}-Specific Product Attributes</p>
                <p className="text-xs text-muted-foreground">
                  Vendors must fill required attributes when creating products in this {entityLower}.
                </p>
              </div>
              <Button type="button" size="sm" variant="outline" onClick={addAttribute}>
                <Plus className="size-3.5" /> Add Attribute
              </Button>
            </div>

            {attributes.length === 0 ? (
              <p className="rounded-lg border border-dashed p-3 text-center text-xs text-muted-foreground">
                No custom attributes configured yet.
              </p>
            ) : (
              <div className="space-y-2.5">
                {attributes.map((attr, idx) => (
                  <div key={idx} className="grid gap-2 rounded-lg border bg-muted/20 p-3 sm:grid-cols-12">
                    <div className="sm:col-span-3">
                      <Input
                        placeholder="Label (e.g. Size)"
                        value={attr.label}
                        onChange={(e) =>
                          updateAttr(idx, {
                            label: e.target.value,
                            ...(!attr.name ? { name: e.target.value.toLowerCase().replace(/[^a-z0-9_]+/g, "_") } : {}),
                          })
                        }
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <Input
                        placeholder="Key (e.g. size)"
                        value={attr.name}
                        onChange={(e) => updateAttr(idx, { name: e.target.value })}
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <Select
                        value={attr.type}
                        onValueChange={(v) => updateAttr(idx, { type: v as CategoryAttributeType })}
                      >
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="text">Text</SelectItem>
                          <SelectItem value="number">Number</SelectItem>
                          <SelectItem value="select">Select Dropdown</SelectItem>
                          <SelectItem value="multiselect">Multi-Select</SelectItem>
                          <SelectItem value="radio">Radio Options</SelectItem>
                          <SelectItem value="checkbox">Checkbox</SelectItem>
                          <SelectItem value="boolean">Yes / No</SelectItem>
                          <SelectItem value="date">Date</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="flex items-center justify-between gap-2 sm:col-span-3">
                      <label className="flex items-center gap-1.5 text-xs">
                        <Checkbox
                          checked={attr.required}
                          onCheckedChange={(c) => updateAttr(idx, { required: Boolean(c) })}
                        />
                        Req
                      </label>
                      <Button type="button" size="icon" variant="ghost" onClick={() => removeAttr(idx)}>
                        <Trash2 className="size-4 text-destructive" />
                      </Button>
                    </div>
                    {attr.type === "select" ? (
                      <div className="sm:col-span-12">
                        <Input
                          placeholder="Dropdown options (comma-separated, e.g. S, M, L, XL)"
                          value={attr.optionsText}
                          onChange={(e) => updateAttr(idx, { optionsText: e.target.value })}
                        />
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : editing ? "Save Changes" : `Create ${entityLabel}`}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

