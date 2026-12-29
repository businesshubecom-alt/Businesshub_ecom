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
        "inline-flex shrink-0 items-center gap-2.5 text-lg font-extrabold tracking-tight",
        tone === "light" ? "text-white" : "text-secondary",
        className,
      )}
    >
      <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
        <ShoppingBag className="size-4.5" />
      </span>
      <span>
        Bzness<span className="text-primary">Hub</span>
      </span>
    </Link>
  );
}
