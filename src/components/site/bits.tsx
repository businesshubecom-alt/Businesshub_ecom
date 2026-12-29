"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Package, ShoppingBag, Star, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { label } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export function Logo({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      className={cn(
        "flex shrink-0 items-center gap-2 rounded-[var(--radius-button)] text-lg font-extrabold tracking-tight focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-blush focus-visible:ring-offset-2 focus-visible:ring-offset-ink",
        className,
      )}
    >
      <span className="flex size-8 items-center justify-center rounded-[var(--radius-button)] bg-linear-to-b from-[#FF2A42] to-[#D90019] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.38),0_4px_12px_rgba(255,0,30,0.35)]">
        <ShoppingBag className="size-4.5" />
      </span>
      Bznesshub
    </Link>
  );
}

export function ProductThumbnail({
  src,
  alt = "",
  className,
}: {
  src: string | null | undefined;
  alt?: string;
  className?: string;
}) {
  return (
    <span className={cn("flex shrink-0 items-center justify-center overflow-hidden rounded-xl bg-muted", className)}>
      {src ? <img src={src} alt={alt} loading="lazy" className="size-full object-cover" /> : <Package className="size-5 text-muted-foreground" />}
    </span>
  );
}

const TONES: Record<string, string> = {
  approved: "bg-success/12 text-success",
  active: "bg-success/12 text-success",
  paid: "bg-success/12 text-success",
  delivered: "bg-success/12 text-success",
  pending: "bg-warning/15 text-warning",
  under_review: "bg-info/12 text-info",
  info_requested: "bg-warning/15 text-warning",
  placed: "bg-warning/15 text-warning",
  processing: "bg-info/12 text-info",
  shipped: "bg-info/12 text-info",
  rejected: "bg-destructive/10 text-destructive",
  cancelled: "bg-destructive/10 text-destructive",
  failed: "bg-destructive/10 text-destructive",
  suspended: "bg-destructive/10 text-destructive",
  deactivated: "bg-destructive/10 text-destructive",
  expired: "bg-destructive/10 text-destructive",
};
const NAMES: Record<string, string> = { pending: "Pending", info_requested: "Information requested" };

export function StatusBadge({ status, text }: { status: string; text?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
        TONES[status] ?? "bg-muted text-muted-foreground",
      )}
    >
      {text ?? NAMES[status] ?? label(status)}
    </span>
  );
}

export function Stars({ value, count }: { value: number; count?: number }) {
  const filledStars = Math.round(value);
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-foreground">
      <span className="inline-flex items-center gap-0.5" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={cn(
              "size-3.5 shrink-0",
              value > 0 && star <= filledStars
                ? "fill-royal text-royal"
                : "fill-transparent text-[#CEB8B0]",
            )}
          />
        ))}
      </span>
      <span className="font-semibold text-foreground">{value > 0 ? value.toFixed(1) : "No ratings"}</span>
      {count !== undefined && count > 0 ? (
        <span className="text-muted-foreground">({count})</span>
      ) : null}
    </span>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  text,
  children,
}: {
  icon: LucideIcon;
  title: string;
  text?: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-dashed bg-muted/40 px-6 py-12 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-background text-muted-foreground shadow-card">
        <Icon className="size-5" />
      </span>
      <h3 className="mt-4 font-semibold">{title}</h3>
      {text ? <p className="mt-1 max-w-sm text-sm text-muted-foreground">{text}</p> : null}
      {children ? <div className="mt-4 flex flex-wrap justify-center gap-2">{children}</div> : null}
    </div>
  );
}

export function StatCard({ icon: Icon, name, value, hint }: { icon: LucideIcon; name: string; value: ReactNode; hint?: string }) {
  return (
    <div className="rounded-[var(--radius-card)] border border-border bg-card p-4 shadow-[var(--shadow-card)] transition-all hover:-translate-y-0.5 hover:shadow-[var(--shadow-card-hover)]">
      <div className="flex items-center justify-between gap-2">
        <p className="min-w-0 truncate text-sm font-medium text-muted-foreground">{name}</p>
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-blush text-royal">
          <Icon className="size-4" />
        </span>
      </div>
      <p className="mt-3 text-2xl font-bold tracking-tight">{value}</p>
      {hint ? <p className="mt-1 text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

export function ConfirmButton({
  title,
  text,
  onConfirm,
  children,
  confirmLabel = "Confirm",
}: {
  title: string;
  text: string;
  onConfirm: () => void;
  children: ReactNode;
  confirmLabel?: string;
}) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>{children}</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{text}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm}>{confirmLabel}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/** A button that asks for a written reason before running an action. */
export function ReasonDialog({
  title,
  text,
  fieldLabel = "Reason",
  required = true,
  onSubmit,
  children,
}: {
  title: string;
  text?: string;
  fieldLabel?: string;
  required?: boolean;
  onSubmit: (reason: string) => void;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {text ? <DialogDescription>{text}</DialogDescription> : null}
        </DialogHeader>
        <div className="space-y-2">
          <Label htmlFor="reason-field">{fieldLabel}</Label>
          <Textarea id="reason-field" value={reason} onChange={(e) => setReason(e.target.value)} rows={4} maxLength={1000} />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button
            disabled={required && reason.trim().length < 3}
            onClick={() => {
              onSubmit(reason.trim());
              setOpen(false);
              setReason("");
            }}
          >
            Submit
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function RouteError({ error, reset }: { error: unknown; reset: () => void }) {
  const router = useRouter();
  return (
    <div className="mx-auto max-w-md px-4 py-24 text-center">
      <h1 className="text-xl font-semibold">This page didn't load</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        {error instanceof Error ? error.message : "Something went wrong."}
      </p>
      <Button
        className="mt-6"
        onClick={() => {
          router.refresh();
          reset();
        }}
      >
        Try again
      </Button>
    </div>
  );
}

export function RouteNotFound() {
  return (
    <div className="mx-auto max-w-md px-4 py-24 text-center">
      <h1 className="text-xl font-semibold">We couldn't find that</h1>
      <p className="mt-2 text-sm text-muted-foreground">It may have been removed or is no longer available.</p>
      <Button asChild className="mt-6">
        <Link href="/">Back to shopping</Link>
      </Button>
    </div>
  );
}

export function PageTitle({ title, text, children }: { title: string; text?: string; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        {text ? <p className="mt-1 text-sm text-muted-foreground">{text}</p> : null}
      </div>
      {children ? <div className="flex flex-wrap gap-2">{children}</div> : null}
    </div>
  );
}
