"use client";

import { Suspense, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ChevronDown,
  ChevronRight,
  Crown,
  Gift,
  Heart,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Search,
  ShieldCheck,
  ShoppingCart,
  Store,
  User as UserIcon,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { useAppDispatch, useAppSelector, useAuth } from "@/hooks";
import { categoryService } from "@/services/category.service";
import { logoutUser } from "@/store/slices/authSlice";
import type { Category } from "@/types";
import { cn } from "@/lib/utils";
import { BrandLogo } from "@/components/common/BrandLogo";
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

function SearchParamsReader({ onChange }: { onChange: (cat: string | null) => void }) {
  const searchParams = useSearchParams();
  const cat = searchParams.get("category");
  useEffect(() => {
    onChange(cat);
  }, [cat, onChange]);
  return null;
}

export function CustomerShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const dispatch = useAppDispatch();
  const { user, wishlistIds } = useAuth();
  const cartItems = useAppSelector((s) => s.cart.items);
  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  const [query, setQuery] = useState("");
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [badgeBounceKey, setBadgeBounceKey] = useState(0);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const prevCartCount = useRef<number | null>(null);

  useEffect(() => {
    let active = true;
    void categoryService
      .listCategories({ rootOnly: true, includeInactive: false })
      .then((cats) => {
        if (active) setCategories(cats);
      })
      .catch(() => { });
    return () => {
      active = false;
    };
  }, []);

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

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    router.push(query.trim() ? `/products?q=${encodeURIComponent(query.trim())}` : "/products");
  };

  const handleLogout = async () => {
    await dispatch(logoutUser());
    toast.success("Signed out");
    router.push("/login");
  };

  const iconLink =
    "relative flex size-9 items-center justify-center rounded-[var(--radius-button)] border border-transparent text-white transition-all duration-200 hover:border-blush/25 hover:bg-royal/75 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-blush focus-visible:ring-offset-2 focus-visible:ring-offset-ink";

  const navPill = (active: boolean) =>
    cn(
      "relative inline-flex items-center gap-1 rounded-[var(--radius-button)] px-3 py-1.5 text-sm font-medium transition-all duration-200 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-blush",
      active
        ? "bg-ink/65 text-white ring-1 ring-blush/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_4px_12px_rgba(1,3,19,0.35)] after:absolute after:inset-x-2.5 after:-bottom-0.5 after:h-0.5 after:rounded-full after:bg-crimson after:shadow-[0_0_8px_rgba(255,0,30,0.85)]"
        : "text-blush/90 hover:bg-white/14 hover:text-white hover:ring-1 hover:ring-blush/20 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]",
    );

  const searchForm = (
    <form
      onSubmit={handleSearch}
      role="search"
      className="flex h-10 w-full min-w-0 flex-1 overflow-hidden rounded-[var(--radius-button)] bg-white/95 ring-1 ring-blush/35 shadow-[inset_0_1px_2px_rgba(1,3,19,0.08),0_4px_16px_rgba(1,3,19,0.22)] transition-all duration-200 focus-within:bg-white focus-within:ring-2 focus-within:ring-crimson focus-within:shadow-[0_0_0_3px_rgba(255,0,30,0.18),0_6px_20px_rgba(1,3,19,0.28)]"
    >
      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search products, brands, or categories..."
        aria-label="Search products"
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

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-background text-foreground">
      <Suspense fallback={null}>
        <SearchParamsReader onChange={setActiveCategory} />
      </Suspense>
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
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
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
                <SheetTitle className="text-base font-bold text-white">Browse Bzness Hub</SheetTitle>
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
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "flex items-center justify-between rounded-[var(--radius-button)] px-3 py-2.5 text-sm font-medium transition-colors hover:bg-blush/80 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
                      pathname === "/products" && !activeCategory
                        ? "bg-blush font-semibold text-royal"
                        : "text-foreground",
                    )}
                  >
                    <span>All Products</span>
                    <ChevronRight className="size-4 text-muted-foreground" />
                  </Link>
                  {categories.map((cat) => (
                    <div key={cat.id} className="space-y-0.5">
                      <Link
                        href={`/products?category=${cat.slug}`}
                        onClick={() => setMobileOpen(false)}
                        className={cn(
                          "flex items-center justify-between rounded-[var(--radius-button)] px-3 py-2.5 text-sm font-medium transition-colors hover:bg-blush/80 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
                          activeCategory === cat.slug
                            ? "bg-blush font-semibold text-royal"
                            : "text-foreground",
                        )}
                      >
                        <span>{cat.name}</span>
                        <ChevronRight className="size-4 text-muted-foreground" />
                      </Link>
                      {cat.subcategories.map((sub) => (
                        <Link
                          key={sub.id}
                          href={`/products?category=${cat.slug}&subcategory=${sub.id}`}
                          onClick={() => setMobileOpen(false)}
                          className="block rounded-[var(--radius-button)] py-1.5 pr-3 pl-6 text-xs text-muted-foreground hover:bg-blush/60 hover:text-royal"
                        >
                          ↳ {sub.name}
                        </Link>
                      ))}
                    </div>
                  ))}
                </div>

                <div className="mt-6 border-t border-border pt-4">
                  <p className="px-3 pb-2 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                    Account &amp; Partner
                  </p>
                  <div className="space-y-1">
                    <Link
                      href="/account/orders"
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center gap-2.5 rounded-[var(--radius-button)] px-3 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-blush/80"
                    >
                      <Package className="size-4 text-royal" /> My Orders
                    </Link>
                    <Link
                      href="/account/wishlist"
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center gap-2.5 rounded-[var(--radius-button)] px-3 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-blush/80"
                    >
                      <Heart className="size-4 text-royal" /> Wishlist
                    </Link>
                    <Link
                      href="/account/membership"
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center gap-2.5 rounded-[var(--radius-button)] px-3 py-2.5 text-sm font-semibold text-crimson transition-colors hover:bg-blush/80"
                    >
                      <Crown className="size-4" /> Membership &amp; Referrals
                    </Link>
                    <Link
                      href="/vendor/kyc"
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center gap-2.5 rounded-[var(--radius-button)] px-3 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-blush/80"
                    >
                      <Store className="size-4 text-royal" /> Sell on Bzness Hub
                    </Link>
                  </div>
                </div>
              </nav>
            </SheetContent>
          </Sheet>

          <BrandLogo tone="light" />

          <DropdownMenu>
            <DropdownMenuTrigger className="group hidden h-9 cursor-pointer items-center gap-1 rounded-[var(--radius-button)] border border-transparent px-3 text-sm font-medium text-white transition-all duration-200 hover:border-blush/25 hover:bg-royal/75 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-blush focus-visible:ring-offset-2 focus-visible:ring-offset-ink md:flex">
              Categories
              <ChevronDown className="size-3.5 transition-transform duration-200 group-data-[state=open]:rotate-180" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-56">
              <DropdownMenuItem asChild>
                <Link href="/products">All Products</Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              {categories.map((cat) => (
                <DropdownMenuItem key={cat.id} asChild>
                  <Link href={`/products?category=${cat.slug}`}>{cat.name}</Link>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          <div className="hidden min-w-0 flex-1 md:flex">{searchForm}</div>

          <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-1.5">
            <Link href="/account/wishlist" aria-label="Wishlist" className={iconLink}>
              <Heart className="size-5" />
              {wishlistIds.length > 0 ? (
                <span className="absolute -top-0.5 -right-0.5 flex min-w-4 items-center justify-center rounded-full bg-linear-to-b from-[#FF1F38] to-[#D90019] px-1 text-[10px] font-bold text-white shadow-[0_2px_6px_rgba(255,0,30,0.45)]">
                  {wishlistIds.length}
                </span>
              ) : null}
            </Link>

            <Link href="/cart" aria-label={`Cart (${cartCount} items)`} className={iconLink}>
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

            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger className="group flex h-9 cursor-pointer items-center gap-1.5 rounded-[var(--radius-button)] border border-transparent px-2.5 text-sm font-medium text-white transition-all duration-200 hover:border-blush/25 hover:bg-royal/75 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-blush focus-visible:ring-offset-2 focus-visible:ring-offset-ink">
                  <UserIcon className="size-4.5" />
                  <span className="hidden max-w-28 truncate sm:inline">{user.fullName.split(" ")[0]}</span>
                  <ChevronDown className="size-3.5 transition-transform duration-200 group-data-[state=open]:rotate-180" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel className="truncate">
                    <p className="font-semibold">{user.fullName}</p>
                    <p className="text-xs font-normal text-muted-foreground">{user.email}</p>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link href="/account"><UserIcon /> My Profile</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/account/orders"><Package /> My Orders</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/account/wallet"><Wallet /> Wallet &amp; Withdrawals</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/account/membership"><Crown /> Membership</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/account/referrals"><Gift /> Referrals &amp; Rewards</Link>
                  </DropdownMenuItem>
                  {user.roles.includes("vendor") || user.role === "vendor" ? (
                    <DropdownMenuItem asChild>
                      <Link href="/vendor"><LayoutDashboard /> Vendor Dashboard</Link>
                    </DropdownMenuItem>
                  ) : (
                    <DropdownMenuItem asChild>
                      <Link href="/vendor/kyc"><Store /> Become a Vendor</Link>
                    </DropdownMenuItem>
                  )}
                  {user.roles.includes("admin") || user.role === "admin" ? (
                    <DropdownMenuItem asChild>
                      <Link href="/admin"><ShieldCheck /> Admin Dashboard</Link>
                    </DropdownMenuItem>
                  ) : null}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={() => void handleLogout()}>
                    <LogOut /> Sign Out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Link
                href="/login"
                className="inline-flex h-9 items-center rounded-[var(--radius-button)] bg-linear-to-b from-white to-blush px-3.5 text-sm font-semibold text-ink ring-1 ring-white/55 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_4px_14px_rgba(1,3,19,0.28)] transition-all duration-200 hover:from-white hover:to-white hover:shadow-[inset_0_1px_0_rgba(255,255,255,1),0_6px_18px_rgba(252,235,229,0.26)] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-blush focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
              >
                Sign in
              </Link>
            )}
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
            <Link href="/products" className={navPill(pathname === "/products" && !activeCategory)}>
              All Products
            </Link>
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/products?category=${cat.slug}`}
                className={navPill(pathname === "/products" && activeCategory === cat.slug)}
              >
                {cat.name}
              </Link>
            ))}
            <Link
              href="/account/membership"
              className={cn(navPill(pathname.startsWith("/account/membership")), "ml-auto")}
            >
              <Crown className="size-3.5 text-blush" aria-hidden="true" /> Partner Membership
            </Link>
          </div>
        </nav>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="mt-16 border-t border-royal/40 bg-ink text-white">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <BrandLogo tone="light" />
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-blush/75">
              Multi-vendor marketplace powered by verified Indian sellers, transparent pricing, and a 3-level partner membership ecosystem.
            </p>
          </div>
          <div className="space-y-2.5 text-sm">
            <p className="font-semibold tracking-wide text-white">Marketplace</p>
            <Link href="/products" className="block w-fit rounded-sm text-blush/80 transition-colors hover:text-white">All Products</Link>
            <Link href="/cart" className="block w-fit rounded-sm text-blush/80 transition-colors hover:text-white">Shopping Cart</Link>
            <Link href="/account/wishlist" className="block w-fit rounded-sm text-blush/80 transition-colors hover:text-white">Wishlist</Link>
          </div>
          <div className="space-y-2.5 text-sm">
            <p className="font-semibold tracking-wide text-white">Partner &amp; Wallet</p>
            <Link href="/account/membership" className="block w-fit rounded-sm text-blush/80 transition-colors hover:text-white">Membership Plans</Link>
            <Link href="/account/referrals" className="block w-fit rounded-sm text-blush/80 transition-colors hover:text-white">Referral Dashboard</Link>
            <Link href="/account/wallet" className="block w-fit rounded-sm text-blush/80 transition-colors hover:text-white">Wallet &amp; Withdrawals</Link>
          </div>
          <div className="space-y-2.5 text-sm">
            <p className="font-semibold tracking-wide text-white">Portals</p>
            <Link href="/login" className="block w-fit rounded-sm text-blush/80 transition-colors hover:text-white">Customer / Partner Login</Link>
            <Link href="/vendor" className="block w-fit rounded-sm text-blush/80 transition-colors hover:text-white">Vendor Dashboard</Link>
            <Link href="/admin" className="block w-fit rounded-sm text-blush/80 transition-colors hover:text-white">Admin Dashboard</Link>
          </div>
        </div>
        <div className="border-t border-blush/15 bg-royal/30">
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-4 text-xs text-blush/75 sm:flex-row">
            <p>© 2026 Bzness Hub. Built for multi-vendor commerce.</p>
            <p>Verified independent sellers across India</p>
          </div>
        </div>
      </footer>
    </div >
  );
}
