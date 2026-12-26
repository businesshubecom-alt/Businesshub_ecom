"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bell, ChevronDown, Heart, LayoutDashboard, LogOut, Package, Search, ShieldCheck, ShoppingCart, Store, User, UserCircle } from "lucide-react";
import { getCategories } from "@/lib/catalog.actions";
import { useMe } from "@/lib/auth";
import { useCart } from "@/lib/shop";
import { clearDemoSession } from "@/lib/demo-session";
import { clearActiveLocalUser } from "@/lib/local-store";
import { Logo } from "./bits";
import { NotificationBell } from "./NotificationBell";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function useSignOut() {
  const qc = useQueryClient();
  const router = useRouter();
  return async () => {
    await qc.cancelQueries();
    qc.clear();
    clearDemoSession();
    clearActiveLocalUser();
    router.replace("/auth");
  };
}

export function useCategories() {
  return useQuery({ queryKey: ["categories"], queryFn: () => getCategories(), staleTime: 5 * 60_000 });
}

export function AccountMenu({ tone = "dark" }: { tone?: "dark" | "light" }) {
  const { data: me, isLoading } = useMe();
  const signOut = useSignOut();
  if (isLoading) return <Skeleton className="h-9 w-20 bg-foreground/10" />;
  if (!me)
    return (
      <Link
        href="/auth"
        className={
          tone === "dark"
            ? "rounded-lg bg-linear-to-b from-brand to-brand/90 px-3.5 py-2 text-sm font-semibold text-brand-foreground shadow-[inset_0_1px_0_oklch(1_0_0/50%),0_4px_14px_oklch(0.79_0.16_72/28%)] transition-all duration-200 hover:-translate-y-0.5 hover:brightness-105 hover:shadow-[inset_0_1px_0_oklch(1_0_0/60%),0_6px_18px_oklch(0.79_0.16_72/40%)] active:translate-y-0 active:scale-[0.98]"
            : "rounded-lg bg-primary px-3.5 py-2 text-sm font-semibold text-primary-foreground transition-all duration-200 hover:bg-primary/90"
        }
      >
        Sign in
      </Link>
    );
  const name = me.profile?.full_name || me.email;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="group flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium transition-all duration-200 hover:bg-white/12 active:scale-[0.98]">
        {me.profile?.avatar_url ? (
          <img src={me.profile.avatar_url} alt="" className="size-7 rounded-full object-cover ring-1 ring-white/25" />
        ) : (
          <User className="size-5" />
        )}
        <span className="hidden max-w-28 truncate sm:inline">{name.split(" ")[0]}</span>
        <ChevronDown className="size-3.5 transition-transform duration-200 group-data-[state=open]:rotate-180" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="truncate">{name}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/demo"><UserCircle /> Demo accounts</Link>
        </DropdownMenuItem>
        {me.isSeller ? (
          <DropdownMenuItem asChild>
            <Link href="/seller"><LayoutDashboard /> Seller dashboard</Link>
          </DropdownMenuItem>
        ) : (
          <DropdownMenuItem asChild>
            <Link href="/become-seller"><Store /> Become a seller</Link>
          </DropdownMenuItem>
        )}
        {me.isAdmin ? (
          <DropdownMenuItem asChild>
            <Link href="/admin"><ShieldCheck /> Super Admin</Link>
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuItem asChild>
          <Link href="/orders"><Package /> My orders</Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/wishlist"><Heart /> Wishlist</Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/notifications"><Bell /> Notifications</Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => void signOut()}>
          <LogOut /> Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function Header() {
  const { data: me } = useMe();
  const { data: categories } = useCategories();
  const router = useRouter();
  const pathname = usePathname();
  const { data: cart } = useCart();
  const cartCount = cart?.reduce((n, l) => n + l.quantity, 0) ?? 0;
  const iconLink =
    "relative flex size-9 items-center justify-center rounded-full border border-transparent transition-all duration-200 hover:scale-105 hover:border-white/15 hover:bg-white/12 active:scale-95";
  const [q, setQ] = useState("");
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    router.push(q.trim() ? `/products?q=${encodeURIComponent(q.trim())}` : "/products");
  };
  const search = (
    <form
      onSubmit={submit}
      role="search"
      className="flex h-10 min-w-0 flex-1 overflow-hidden rounded-lg bg-white/95 ring-1 ring-white/25 shadow-[inset_0_1px_1px_oklch(1_0_0/75%),0_2px_10px_oklch(0.12_0.06_262/18%)] transition-all duration-200 focus-within:bg-white focus-within:ring-2 focus-within:ring-brand/85 focus-within:shadow-[0_0_0_4px_oklch(0.79_0.16_72/18%),0_8px_22px_oklch(0.12_0.06_262/25%)]"
    >
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search for products"
        aria-label="Search for products"
        className="min-w-0 flex-1 bg-transparent px-3.5 text-sm text-foreground outline-hidden placeholder:text-muted-foreground"
      />
      <button
        aria-label="Search"
        className="group flex w-11 shrink-0 items-center justify-center bg-linear-to-b from-brand to-brand/90 text-brand-foreground shadow-[inset_0_1px_0_oklch(1_0_0/45%)] transition-all duration-200 hover:brightness-105 active:scale-95"
      >
        <Search className="size-4.5 transition-transform duration-200 group-hover:scale-110" />
      </button>
    </form>
  );
  return (
    <header
      className={`nav-gloss-header sticky top-0 z-40 overflow-hidden border-b border-white/15 text-primary-foreground backdrop-blur-xl backdrop-saturate-150 transition-all duration-300 ${
        scrolled
          ? "bg-primary/82 shadow-[0_12px_36px_oklch(0.12_0.06_262/42%),inset_0_1px_0_oklch(1_0_0/26%)]"
          : "bg-primary/90 shadow-[0_8px_26px_oklch(0.15_0.06_262/28%),inset_0_1px_0_oklch(1_0_0/22%)]"
      }`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-linear-to-b from-white/14 via-white/[0.02] to-black/15"
      />
      <div
        aria-hidden="true"
        className="nav-gloss-sheen pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-linear-to-r from-transparent via-white/[0.08] to-transparent"
      />
      <div className="relative mx-auto flex max-w-7xl items-center gap-3 px-4 py-3">
        <div className="transition-transform duration-200 hover:scale-[1.02]">
          <Logo />
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger className="group hidden items-center gap-1 rounded-lg px-2.5 py-2 text-sm font-medium transition-all duration-200 hover:bg-white/12 active:scale-[0.98] md:flex">
            Categories <ChevronDown className="size-3.5 transition-transform duration-200 group-data-[state=open]:rotate-180" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-52">
            <DropdownMenuItem asChild>
              <Link href="/products">All products</Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            {categories?.map((c) => (
              <DropdownMenuItem key={c.id} asChild>
                <Link href={`/category/${c.slug}`}>
                  {c.name}
                </Link>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        <div className="hidden min-w-0 flex-1 md:flex">{search}</div>
        <div className="ml-auto flex shrink-0 items-center gap-1.5">
          <Link href="/wishlist" aria-label="Wishlist" className={iconLink}>
            <Heart className="size-5" />
          </Link>
          <Link href="/cart" aria-label={`Cart, ${cartCount} items`} className={iconLink}>
            <ShoppingCart className="size-5" />
            {cartCount > 0 ? (
              <span className="animate-in zoom-in-75 duration-200 absolute -top-0.5 -right-0.5 flex min-w-4.5 items-center justify-center rounded-full bg-brand px-1 text-[10px] font-bold text-brand-foreground shadow-sm">
                {cartCount > 99 ? "99+" : cartCount}
              </span>
            ) : null}
          </Link>
          {me ? <NotificationBell /> : null}
          <AccountMenu />
        </div>
      </div>
      <div className="relative px-4 pb-3 md:hidden">{search}</div>
      <nav className="relative border-t border-white/12 bg-white/[0.06] backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center gap-5 overflow-x-auto px-4 py-2 text-sm whitespace-nowrap">
          <Link
            href="/products"
            className={`relative py-0.5 font-medium transition-colors duration-200 after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:origin-left after:rounded-full after:bg-brand after:transition-transform after:duration-200 hover:text-brand hover:after:scale-x-100 ${
              pathname === "/products" ? "text-brand after:scale-x-100" : "text-primary-foreground after:scale-x-0"
            }`}
          >
            All products
          </Link>
          {categories?.slice(0, 6).map((c) => {
            const active = pathname === `/category/${c.slug}`;
            return (
              <Link
                key={c.id}
                href={`/category/${c.slug}`}
                className={`relative py-0.5 transition-colors duration-200 after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:origin-left after:rounded-full after:bg-brand after:transition-transform after:duration-200 hover:text-brand hover:after:scale-x-100 ${
                  active ? "font-medium text-brand after:scale-x-100" : "text-primary-foreground/80 after:scale-x-0"
                }`}
              >
                {c.name}
              </Link>
            );
          })}
        </div>
      </nav>
    </header>
  );
}

function Footer() {
  return (
    <footer className="mt-16 bg-primary text-primary-foreground">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <Logo />
          <p className="mt-3 max-w-xs text-sm text-primary-foreground/70">
            A marketplace where independent sellers reach customers across India.
          </p>
        </div>
        <div className="space-y-2 text-sm">
          <p className="font-semibold">Shop</p>
          <Link href="/products" className="block text-primary-foreground/70 hover:text-brand">All products</Link>
          <Link href="/cart" className="block text-primary-foreground/70 hover:text-brand">Cart</Link>
          <Link href="/wishlist" className="block text-primary-foreground/70 hover:text-brand">Wishlist</Link>
        </div>
        <div className="space-y-2 text-sm">
          <p className="font-semibold">Your account</p>
          <Link href="/auth" className="block text-primary-foreground/70 hover:text-brand">Sign in or register</Link>
          <Link href="/orders" className="block text-primary-foreground/70 hover:text-brand">My orders</Link>
        </div>
      </div>
      <div className="border-t border-primary-foreground/10 py-4 text-center text-xs text-primary-foreground/60">
        © 2026 Bznesshub. All rights reserved.
      </div>
    </footer>
  );
}

export function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}

export function Container({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto max-w-7xl px-4 py-8 ${className}`}>{children}</div>;
}
