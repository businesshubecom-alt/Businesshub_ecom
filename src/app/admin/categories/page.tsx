"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import { ChevronDown, ChevronRight, Edit3, FolderPlus, Plus, Power, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useDebounce } from "@/hooks";
import { getOptimizedImageUrl } from "@/lib/cloudinary";
import { categoryService } from "@/services/category.service";
import type { Category } from "@/types";
import { errMsg } from "@/utils/format";
import { LoadingSkeleton, PageHeader } from "@/components/common/States";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const CategoryFormModal = dynamic(
  () => import("@/components/admin/CategoryFormModal").then((m) => m.CategoryFormModal),
  { ssr: false },
);

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [defaultParentId, setDefaultParentId] = useState<string | null>(null);
  const [isSubMode, setIsSubMode] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);
  const [reassignTo, setReassignTo] = useState<string>("__none__");
  const [busy, setBusy] = useState(false);

  const debouncedSearch = useDebounce(search, 250);

  const load = async () => {
    setLoading(true);
    try {
      const list = await categoryService.listCategories({ includeInactive: true, withCounts: true });
      setCategories(list);
      setExpanded((prev) => {
        if (prev.size > 0) return prev;
        const auto = new Set<string>();
        for (const cat of list) {
          if ((cat.children && cat.children.length > 0) || cat.subcategories.length > 0) {
            auto.add(cat.id);
          }
        }
        return auto;
      });
    } catch (error) {
      toast.error(errMsg(error));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const toggleExpand = (id: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const openCreate = (parentId: string | null = null, subMode = false) => {
    setEditing(null);
    setDefaultParentId(parentId);
    setIsSubMode(subMode);
    setModalOpen(true);
  };

  const openEdit = (cat: Category) => {
    setEditing(cat);
    setDefaultParentId(null);
    setIsSubMode(Boolean(cat.parentCategory));
    setModalOpen(true);
  };

  const toggleActive = async (cat: Category) => {
    setBusy(true);
    try {
      await categoryService.toggleCategoryStatus(cat.id, cat.isActive === false);
      toast.success(cat.isActive === false ? "Category activated" : "Category deactivated");
      await load();
    } catch (error) {
      toast.error(errMsg(error));
    } finally {
      setBusy(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      const targetId = reassignTo === "__none__" ? undefined : reassignTo;
      const res = await categoryService.deleteCategory(deleteTarget.id, targetId);
      toast.success(
        res.reassignedProducts > 0
          ? `Deleted and reassigned ${res.reassignedProducts} product(s)`
          : "Category deleted",
      );
      setDeleteTarget(null);
      setReassignTo("__none__");
      await load();
    } catch (error) {
      toast.error(errMsg(error));
    } finally {
      setBusy(false);
    }
  };

  const filteredRoots = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    return categories.filter((c) => {
      const isRoot = !c.parentCategory;
      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" && c.isActive !== false) ||
        (statusFilter === "inactive" && c.isActive === false);
      if (!q) return isRoot && matchesStatus;
      return (
        matchesStatus &&
        (c.name.toLowerCase().includes(q) || c.slug.toLowerCase().includes(q))
      );
    });
  }, [categories, debouncedSearch, statusFilter]);

  const byId = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const renderCategoryRow = (cat: Category, depth = 0) => {
    const childMap = new Map<string, Category>();
    for (const child of cat.children ?? []) {
      childMap.set(child.id, byId.get(child.id) ?? child);
    }
    for (const sub of cat.subcategories ?? []) {
      if (!childMap.has(sub.id)) {
        const doc = byId.get(sub.id);
        childMap.set(
          sub.id,
          doc ?? {
            id: sub.id,
            name: sub.name,
            slug: sub.slug,
            parentCategory: cat.id,
            isActive: sub.isActive !== false,
            subcategories: [],
            children: [],
            productCount: sub.productCount ?? 0,
          },
        );
      }
    }
    const children = Array.from(childMap.values());
    const hasChildren = children.length > 0;
    const isOpen = expanded.has(cat.id);
    const imgSrc = getOptimizedImageUrl(cat.image || cat.imageUrl, 96);

    return (
      <div key={cat.id}>
        <div
          className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3 text-sm hover:bg-muted/30"
          style={{ paddingLeft: `${16 + depth * 28}px` }}
        >
          <div className="flex min-w-0 items-center gap-3">
            {hasChildren ? (
              <button
                type="button"
                aria-label={isOpen ? "Collapse subcategories" : "Expand subcategories"}
                onClick={() => toggleExpand(cat.id)}
                className="rounded p-1 hover:bg-muted"
              >
                {isOpen ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />}
              </button>
            ) : (
              <span className="size-6 shrink-0" />
            )}

            {imgSrc ? (
              <img
                src={imgSrc}
                alt={cat.name}
                loading="lazy"
                decoding="async"
                className="size-12 rounded-lg border object-cover"
              />
            ) : (
              <div className="flex size-12 shrink-0 items-center justify-center rounded-lg border bg-muted text-sm font-bold text-secondary">
                {cat.name.slice(0, 2).toUpperCase()}
              </div>
            )}

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className={depth > 0 ? "text-[15px] font-semibold text-secondary" : "text-base font-bold text-secondary"}>
                  {cat.name}
                </p>
                <span className="text-sm text-muted-foreground">/{cat.slug}</span>
                {depth > 0 ? (
                  <span className="rounded bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                    Subcategory
                  </span>
                ) : null}
                <StatusBadge status={cat.isActive === false ? "inactive" : "active"} />
              </div>
              <p className="mt-0.5 text-sm text-muted-foreground">
                Order: {cat.displayOrder ?? 0} · {cat.productCount ?? 0} product(s) ·{" "}
                {(cat.attributes ?? []).length} attribute(s)
                {cat.subcategories.length > 0 ? ` · ${cat.subcategories.length} sub` : ""}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <Button size="sm" variant="outline" onClick={() => openCreate(cat.id)}>
              <FolderPlus className="size-3.5" /> Add Sub
            </Button>
            <Button size="sm" variant="outline" onClick={() => openEdit(cat)}>
              <Edit3 className="size-3.5" /> Edit
            </Button>
            <Button
              size="sm"
              variant="secondary"
              disabled={busy}
              onClick={() => void toggleActive(cat)}
            >
              <Power className="size-3.5" /> {cat.isActive === false ? "Activate" : "Deactivate"}
            </Button>
            <Button
              size="sm"
              variant="destructive"
              onClick={() => {
                setDeleteTarget(cat);
                setReassignTo("__none__");
              }}
            >
              <Trash2 className="size-3.5" />
            </Button>
          </div>
        </div>

        {hasChildren && isOpen ? children.map((child) => renderCategoryRow(child, depth + 1)) : null}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Category Management"
        description="Create nested categories, upload WebP images, configure product attributes, and manage visibility"
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              onClick={() => openCreate(categories.find((c) => !c.parentCategory)?.id ?? null, true)}
            >
              <FolderPlus className="size-4" /> New Subcategory
            </Button>
            <Button onClick={() => openCreate(null, false)}>
              <Plus className="size-4" /> New Category
            </Button>
          </div>
        }
      />

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="absolute top-2.5 left-2.5 size-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search categories or slugs..."
            className="pl-8"
          />
        </div>
        <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as typeof statusFilter)}>
          <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="active">Active Only</SelectItem>
            <SelectItem value="inactive">Inactive Only</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <LoadingSkeleton rows={6} />
      ) : (
        <div className="overflow-hidden rounded-xl border bg-card shadow-card">
          {filteredRoots.length === 0 ? (
            <p className="p-8 text-center text-sm text-muted-foreground">
              No categories match your filter.
            </p>
          ) : (
            filteredRoots.map((cat) => renderCategoryRow(cat, 0))
          )}
        </div>
      )}

      {modalOpen ? (
        <CategoryFormModal
          open={modalOpen}
          onOpenChange={setModalOpen}
          editing={editing}
          allCategories={categories}
          defaultParentId={defaultParentId}
          requireParent={isSubMode}
          onSaved={load}
        />
      ) : null}

      <Dialog open={Boolean(deleteTarget)} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Category: {deleteTarget?.name}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 text-sm">
            {(deleteTarget?.productCount ?? 0) > 0 ? (
              <>
                <p className="text-muted-foreground">
                  This category contains <strong>{deleteTarget?.productCount}</strong> product(s).
                  Select a category to reassign them before deleting.
                </p>
                <div className="space-y-1.5">
                  <Label>Reassign Products To</Label>
                  <Select value={reassignTo} onValueChange={setReassignTo}>
                    <SelectTrigger><SelectValue placeholder="Choose target category" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none__">Select a category...</SelectItem>
                      {categories
                        .filter((c) => c.id !== deleteTarget?.id)
                        .map((c) => (
                          <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>
              </>
            ) : (
              <p className="text-muted-foreground">
                Are you sure you want to delete <strong>{deleteTarget?.name}</strong>? This action cannot be undone.
              </p>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>Cancel</Button>
            <Button variant="destructive" disabled={busy} onClick={() => void confirmDelete()}>
              Delete Category
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

