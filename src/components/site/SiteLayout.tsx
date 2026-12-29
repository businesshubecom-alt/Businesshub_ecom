"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  ChevronDown,
  ChevronRight,
  Heart,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Search,
  ShieldCheck,
  ShoppingCart,
  Store,
  User,
  UserCircle,
} from "lucide-react";
import { getCategories } from "@/lib/catalog.actions";
import { useMe } from "@/lib/auth";
import { useCart } from "@/lib/shop";
import { clearDemoSession } from "@/lib/demo-session";
import { clearActiveLocalUser } from "@/lib/local-store";
import { cn } from "@/lib/utils";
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
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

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
  if (isLoading) return <Skeleton className="h-9 w-20 bg-white/15" />;
  if (!me)
    return (
      <Link
        href="/auth"
        className={
          tone === "dark"
            ? "inline-flex h-9 items-center rounded-[var(--radius-button)] bg-linear-to-b from-white to-blush px-3.5 text-sm font-semibold text-ink ring-1 ring-white/55 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_4px_14px_rgba(1,3,19,0.28)] transition-all duration-200 hover:from-white hover:to-white hover:shadow-[inset_0_1px_0_rgba(255,255,255,1),0_6px_18px_rgba(252,235,229,0.26)] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-blush focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
            : "inline-flex h-9 items-center rounded-[var(--radius-button)] bg-royal px-3.5 text-sm font-semibold text-white transition-colors duration-200 hover:bg-ink focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        }
      >
        Sign in
      </Link>
    );
  const name = me.profile?.full_name || me.email;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="group flex h-9 cursor-pointer items-center gap-1.5 rounded-[var(--radius-button)] border border-transparent px-2.5 text-sm font-medium transition-all duration-200 hover:border-blush/25 hover:bg-royal/75 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-blush focus-visible:ring-offset-2 focus-visible:ring-offset-ink">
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

  const [q, setQ] = useState("");
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [badgeBounceKey, setBadgeBounceKey] = useState(0);
  const prevCartCount = useRef<number | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (prevCartCount.current !== null && cartCount > prevCartCount.current) {
      setBadgeBounceKey((k) => k + 1);
    }
    prevCartCount.current = cartCount;
  }, [cartCount]);

  const iconLink =
    "relative flex size-9 items-center justify-center rounded-[var(--radius-button)] border border-transparent text-white transition-all duration-200 hover:border-blush/25 hover:bg-royal/75 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-blush focus-visible:ring-offset-2 focus-visible:ring-offset-ink";

  const submit = (e: FormEvent) => {
    e.preventDefault();
    router.push(q.trim() ? `/products?q=${encodeURIComponent(q.trim())}` : "/products");
  };

  const searchForm = (
    <form
      onSubmit={submit}
      role="search"
      className="flex h-10 w-full min-w-0 flex-1 overflow-hidden rounded-[var(--radius-button)] bg-white/95 ring-1 ring-blush/35 shadow-[inset_0_1px_2px_rgba(1,3,19,0.08),0_4px_16px_rgba(1,3,19,0.22)] transition-all duration-200 focus-within:bg-white focus-within:ring-2 focus-within:ring-crimson focus-within:shadow-[0_0_0_3px_rgba(255,0,30,0.18),0_6px_20px_rgba(1,3,19,0.28)]"
    >
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search for products, brands, or sellers"
        aria-label="Search for products"
        className="min-w-0 flex-1 bg-transparent px-3.5 text-sm text-foreground outline-hidden placeholder:text-muted-foreground"
      />
      <button
        type="submit"
        aria-label="Search"
        className="flex w-11 shrink-0 cursor-pointer items-center justify-center bg-linear-to-b from-[#FF1F38] to-[#D90019] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35)] transition-all duration-200 hover:brightness-110 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ink"
      >
        <Search className="size-4.5" />
      </button>
    </form>
  );

  const navPill = (active: boolean) =>
    cn(
      "relative rounded-[var(--radius-button)] px-3 py-1.5 text-sm font-medium transition-all duration-200 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-blush",
      active
        ? "bg-ink/65 text-white ring-1 ring-blush/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_4px_12px_rgba(1,3,19,0.35)] after:absolute after:inset-x-2.5 after:-bottom-0.5 after:h-0.5 after:rounded-full after:bg-crimson after:shadow-[0_0_8px_rgba(255,0,30,0.85)]"
        : "text-blush/90 hover:bg-white/14 hover:text-white hover:ring-1 hover:ring-blush/20 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]",
    );

  return (
    <header
      className={cn(
        "sticky top-0 z-40 overflow-hidden border-b border-blush/15 text-white backdrop-blur-xl backdrop-saturate-150 transition-all duration-200",
        scrolled
          ? "bg-ink/92 shadow-[inset_0_1px_0_rgba(252,235,229,0.22),0_12px_32px_rgba(1,3,19,0.42)]"
          : "bg-ink/86 shadow-[inset_0_1px_0_rgba(252,235,229,0.2),0_6px_22px_rgba(1,3,19,0.28)]",
      )}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-linear-to-b from-white/[0.11] via-white/[0.02] to-black/25"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(55%_120%_at_18%_0%,rgba(30,60,101,0.52),transparent)]"
      />
      <div
        aria-hidden="true"
        className="nav-gloss-sheen pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-linear-to-r from-transparent via-blush/[0.07] to-transparent"
      />
      <div
        className={cn(
          "relative mx-auto flex max-w-7xl items-center gap-2.5 px-4 transition-[padding] duration-200 sm:gap-4",
          scrolled ? "py-2" : "py-3.5",
        )}
      >
        <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
          <SheetTrigger asChild>
            <button
              type="button"
              aria-label="Open categories menu"
              className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-[var(--radius-button)] border border-transparent text-white transition-all duration-200 hover:border-blush/25 hover:bg-royal/75 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-blush focus-visible:ring-offset-2 focus-visible:ring-offset-ink md:hidden"
            >
              <Menu className="size-5" />
            </button>
          </SheetTrigger>
          <SheetContent side="left" className="flex w-[84vw] max-w-xs flex-col bg-surface p-0 text-foreground">
            <SheetHeader className="border-b border-blush/15 bg-linear-to-r from-ink to-royal px-5 py-4 text-left text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]">
              <SheetTitle className="text-base font-bold text-white">
                Browse Bznesshub
              </SheetTitle>
              <SheetDescription className="text-xs text-blush/85">
                Shop categories and manage your account
              </SheetDescription>
            </SheetHeader>
            <nav aria-label="Mobile categories" className="flex-1 overflow-y-auto px-3 py-4">
              <p className="px-3 pb-2 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                Categories
              </p>
              <div className="space-y-1">
                <Link
                  href="/products"
                  onClick={() => setMobileMenuOpen(false)}
                  className={cn(
                    "flex items-center justify-between rounded-[var(--radius-button)] px-3 py-2.5 text-sm font-medium transition-colors hover:bg-blush/60 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
                    pathname === "/products" ? "bg-blush font-semibold text-royal" : "text-foreground",
                  )}
                >
                  <span>All products</span>
                  <ChevronRight className="size-4 text-muted-foreground" />
                </Link>
                {categories?.map((c) => {
                  const active = pathname === `/category/${c.slug}`;
                  return (
                    <Link
                      key={c.id}
                      href={`/category/${c.slug}`}
                      onClick={() => setMobileMenuOpen(false)}
                      className={cn(
                        "flex items-center justify-between rounded-[var(--radius-button)] px-3 py-2.5 text-sm font-medium transition-colors hover:bg-blush/60 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
                        active ? "bg-blush font-semibold text-royal" : "text-foreground",
                      )}
                    >
                      <span>{c.name}</span>
                      <ChevronRight className="size-4 text-muted-foreground" />
                    </Link>
                  );
                })}
              </div>

              <div className="mt-6 border-t border-border pt-4">
                <p className="px-3 pb-2 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                  Account
                </p>
                <div className="space-y-1">
                  <Link
                    href="/orders"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-2.5 rounded-[var(--radius-button)] px-3 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-blush/60 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <Package className="size-4 text-royal" />
                    My orders
                  </Link>
                  <Link
                    href="/wishlist"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-2.5 rounded-[var(--radius-button)] px-3 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-blush/60 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <Heart className="size-4 text-royal" />
                    Wishlist
                  </Link>
                  <Link
                    href={me?.isSeller ? "/seller" : "/become-seller"}
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-2.5 rounded-[var(--radius-button)] px-3 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-blush/60 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <Store className="size-4 text-royal" />
                    {me?.isSeller ? "Seller dashboard" : "Sell on Bznesshub"}
                  </Link>
                </div>
              </div>
            </nav>
          </SheetContent>
        </Sheet>

        <Logo />

        <DropdownMenu>
          <DropdownMenuTrigger className="group hidden h-9 cursor-pointer items-center gap-1 rounded-[var(--radius-button)] border border-transparent px-3 text-sm font-medium transition-all duration-200 hover:border-blush/25 hover:bg-royal/75 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-blush focus-visible:ring-offset-2 focus-visible:ring-offset-ink md:flex">
            Categories
            <ChevronDown className="size-3.5 transition-transform duration-200 group-data-[state=open]:rotate-180" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-56">
            <DropdownMenuItem asChild>
              <Link href="/products">All products</Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            {categories?.map((c) => (
              <DropdownMenuItem key={c.id} asChild>
                <Link href={`/category/${c.slug}`}>{c.name}</Link>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        <div className="hidden min-w-0 flex-1 md:flex">{searchForm}</div>

        <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-1.5">
          <Link href="/wishlist" aria-label="Wishlist" className={iconLink}>
            <Heart className="size-5" />
          </Link>
          <Link href="/cart" aria-label={`Cart, ${cartCount} items`} className={iconLink}>
            <ShoppingCart className="size-5" />
            {cartCount > 0 ? (
              <span
                key={badgeBounceKey}
                className={cn(
                  "absolute -top-0.5 -right-0.5 flex min-w-4.5 items-center justify-center rounded-full bg-linear-to-b from-[#FF1F38] to-[#D90019] px-1 text-[10px] font-bold text-white shadow-[0_2px_6px_rgba(255,0,30,0.45)]",
                  badgeBounceKey > 0 && "animate-cart-pop",
                )}
              >
                {cartCount > 99 ? "99+" : cartCount}
              </span>
            ) : null}
          </Link>
          {me ? <NotificationBell /> : null}
          <AccountMenu />
        </div>
      </div>

      <div className={cn("relative px-4 transition-[padding] duration-200 md:hidden", scrolled ? "pb-2" : "pb-3")}>
        {searchForm}
      </div>

      <nav
        aria-label="Primary categories"
        className="relative hidden border-t border-white/15 bg-linear-to-r from-[#1E3C65]/92 via-[#24487A]/92 to-[#1E3C65]/92 shadow-[inset_0_1px_0_rgba(252,235,229,0.16)] backdrop-blur-lg md:block"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-linear-to-b from-white/[0.1] via-transparent to-black/15"
        />
        <div
          className={cn(
            "relative mx-auto flex max-w-7xl items-center gap-2 overflow-x-auto px-4 whitespace-nowrap transition-[padding] duration-200",
            scrolled ? "py-1.5" : "py-2",
          )}
        >
          <Link href="/" className={navPill(pathname === "/")}>
            Home
          </Link>
          <Link href="/products" className={navPill(pathname === "/products")}>
            All products
          </Link>
          {categories?.slice(0, 6).map((c) => (
            <Link
              key={c.id}
              href={`/category/${c.slug}`}
              className={navPill(pathname === `/category/${c.slug}`)}
            >
              {c.name}
            </Link>
          ))}
        </div>
      </nav>
    </header>
  );
}

function Footer() {
  const linkClass =
    "block w-fit rounded-sm text-sm text-blush/80 transition-colors duration-150 hover:text-white focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-blush";
  return (
    <footer className="mt-16 border-t border-royal/40 bg-ink text-white">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div className="sm:col-span-2 lg:col-span-1">
          <Logo />
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-blush/75">
            India&apos;s marketplace where verified independent sellers reach shoppers directly.
          </p>
        </div>

        <div className="space-y-2.5">
          <p className="text-sm font-semibold tracking-wide text-white">Shop</p>
          <Link href="/products" className={linkClass}>All products</Link>
          <Link href="/category/electronics" className={linkClass}>Electronics</Link>
          <Link href="/category/fashion" className={linkClass}>Fashion</Link>
          <Link href="/category/home-kitchen" className={linkClass}>Home &amp; Kitchen</Link>
          <Link href="/category/sports" className={linkClass}>Sports &amp; Fitness</Link>
        </div>

        <div className="space-y-2.5">
          <p className="text-sm font-semibold tracking-wide text-white">Your account</p>
          <Link href="/auth" className={linkClass}>Sign in or register</Link>
          <Link href="/orders" className={linkClass}>My orders</Link>
          <Link href="/cart" className={linkClass}>Cart</Link>
          <Link href="/wishlist" className={linkClass}>Wishlist</Link>
        </div>

        <div className="space-y-2.5">
          <p className="text-sm font-semibold tracking-wide text-white">Sell on Bznesshub</p>
          <Link href="/become-seller" className={linkClass}>Become a seller</Link>
          <Link href="/membership" className={linkClass}>Seller plans</Link>
          <Link href="/demo" className={linkClass}>Try demo accounts</Link>
        </div>
      </div>

      <div className="border-t border-blush/15 bg-royal/30">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-4 text-xs text-blush/75 sm:flex-row">
          <p>© 2026 Bznesshub. All rights reserved.</p>
          <p>Verified independent sellers across India</p>
        </div>
      </div>
    </footer>
  );
}

export function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col overflow-x-clip">
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}

export function Container({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto max-w-7xl px-4 py-8 ${className}`}>{children}</div>;
}
