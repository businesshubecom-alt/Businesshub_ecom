import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { cn } from "@/lib/utils";

export function BrandLogo({
  href = "/",
  tone = "light",
  className,
}: {
  href?: string;
  tone?: "light" | "dark";
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex shrink-0 items-center gap-2.5 rounded-[var(--radius-button)] text-lg font-extrabold tracking-tight focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-blush focus-visible:ring-offset-2 focus-visible:ring-offset-ink",
        tone === "light" ? "text-white" : "text-foreground",
        className,
      )}
    >
      <span className="flex size-8 items-center justify-center rounded-[var(--radius-button)] bg-linear-to-b from-[#FF2A42] to-[#D90019] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.38),0_4px_12px_rgba(255,0,30,0.35)]">
        <ShoppingBag className="size-4.5" aria-hidden="true" />
      </span>
      <span>
        Bzness<span className={tone === "light" ? "text-blush" : "text-crimson"}>Hub</span>
      </span>
    </Link>
  );
}
