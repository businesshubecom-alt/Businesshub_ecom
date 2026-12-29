"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronDown,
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
import { logoutUser } from "@/store/slices/authSlice";
import { mockCategories } from "@/services/mocks/db";
import { BrandLogo } from "@/components/common/BrandLogo";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

export function CustomerShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const dispatch = useAppDispatch();
  const { user, wishlistIds } = useAuth();
  const cartItems = useAppSelector((s) => s.cart.items);
  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const [query, setQuery] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    router.push(query.trim() ? `/products?q=${encodeURIComponent(query.trim())}` : "/products");
  };

  const handleLogout = async () => {
    await dispatch(logoutUser());
    toast.success("Signed out");
    router.push("/login");
  };

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-secondary text-white shadow-sm">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3">
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="text-white hover:bg-white/10 md:hidden" aria-label="Open menu">
                <Menu className="size-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72 bg-secondary text-white border-white/10">
              <SheetHeader>
                <SheetTitle className="text-left">
                  <BrandLogo tone="light" />
                </SheetTitle>
              </SheetHeader>
              <nav className="mt-6 flex flex-col gap-1">
                <Link href="/products" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 text-sm hover:bg-white/10">
                  All Products
                </Link>
                {mockCategories.map((cat) => (
                  <Link
                    key={cat.id}
                    href={`/products?category=${cat.slug}`}
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg px-3 py-2 text-sm text-white/80 hover:bg-white/10 hover:text-white"
                  >
                    {cat.name}
                  </Link>
                ))}
                <Link href="/account/membership" onClick={() => setMobileOpen(false)} className="mt-2 rounded-lg px-3 py-2 text-sm text-primary font-semibold hover:bg-white/10">
                  Membership & Referrals
                </Link>
              </nav>
            </SheetContent>
          </Sheet>

          <BrandLogo tone="light" />

          <DropdownMenu>
            <DropdownMenuTrigger className="hidden items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium text-white/90 hover:bg-white/10 md:flex">
              Categories <ChevronDown className="size-3.5" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-56">
              <DropdownMenuItem asChild>
                <Link href="/products">All Products</Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              {mockCategories.map((cat) => (
                <DropdownMenuItem key={cat.id} asChild>
                  <Link href={`/products?category=${cat.slug}`}>{cat.name}</Link>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          <form onSubmit={handleSearch} className="hidden flex-1 md:flex" role="search">
            <div className="flex h-10 w-full max-w-xl overflow-hidden rounded-lg bg-white text-foreground ring-1 ring-white/20 focus-within:ring-2 focus-within:ring-primary">
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search products, brands, or categories..."
                aria-label="Search products"
                className="min-w-0 flex-1 bg-transparent px-3.5 text-sm outline-hidden placeholder:text-muted-foreground"
              />
              <button
                type="submit"
                aria-label="Search"
                className="flex w-11 items-center justify-center bg-primary text-primary-foreground transition hover:bg-primary/90"
              >
                <Search className="size-4" />
              </button>
            </div>
          </form>

          <div className="ml-auto flex items-center gap-1.5">
            <Link
              href="/account/wishlist"
              aria-label="Wishlist"
              className="relative flex size-9 items-center justify-center rounded-full text-white/90 transition hover:bg-white/10 hover:text-white"
            >
              <Heart className="size-5" />
              {wishlistIds.length > 0 ? (
                <span className="absolute -top-0.5 -right-0.5 flex min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-white">
                  {wishlistIds.length}
                </span>
              ) : null}
            </Link>

            <Link
              href="/cart"
              aria-label={`Cart (${cartCount} items)`}
              className="relative flex size-9 items-center justify-center rounded-full text-white/90 transition hover:bg-white/10 hover:text-white"
            >
              <ShoppingCart className="size-5" />
              {cartCount > 0 ? (
                <span className="absolute -top-0.5 -right-0.5 flex min-w-4.5 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-white">
                  {cartCount > 99 ? "99+" : cartCount}
                </span>
              ) : null}
            </Link>

            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm font-medium text-white hover:bg-white/10">
                  <UserIcon className="size-4.5" />
                  <span className="hidden max-w-28 truncate sm:inline">{user.fullName.split(" ")[0]}</span>
                  <ChevronDown className="size-3.5" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel className="truncate">
                    <p className="font-semibold">{user.fullName}</p>
                    <p className="text-xs font-normal text-muted-foreground">{user.email}</p>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {user.role === "customer" ? (
                    <DropdownMenuItem asChild>
                      <Link href="/customer/dashboard"><LayoutDashboard /> Customer Dashboard</Link>
                    </DropdownMenuItem>
                  ) : null}
                  <DropdownMenuItem asChild>
                    <Link href="/account"><UserIcon /> My Profile</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/account/orders"><Package /> My Orders</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/account/wallet"><Wallet /> Wallet & Withdrawals</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/account/membership"><Crown /> Membership</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/account/referrals"><Gift /> Referrals & Rewards</Link>
                  </DropdownMenuItem>
                  {(user.roles.includes("vendor") || user.role === "vendor") ? (
                    <DropdownMenuItem asChild>
                      <Link href="/vendor/dashboard"><LayoutDashboard /> Vendor Dashboard</Link>
                    </DropdownMenuItem>
                  ) : (
                    <DropdownMenuItem asChild>
                      <Link href="/vendor/kyc"><Store /> Become a Vendor</Link>
                    </DropdownMenuItem>
                  )}
                  {(user.roles.includes("admin") || user.role === "admin") ? (
                    <DropdownMenuItem asChild>
                      <Link href="/admin/dashboard"><ShieldCheck /> Admin Dashboard</Link>
                    </DropdownMenuItem>
                  ) : null}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={() => void handleLogout()}>
                    <LogOut /> Sign Out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button asChild size="sm" className="bg-primary text-primary-foreground hover:bg-primary/90">
                <Link href="/login">Sign in</Link>
              </Button>
            )}
          </div>
        </div>

        <div className="px-4 pb-3 md:hidden">
          <form onSubmit={handleSearch} role="search" className="flex h-9 overflow-hidden rounded-lg bg-white text-foreground">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search products..."
              aria-label="Search products"
              className="min-w-0 flex-1 px-3 text-sm outline-hidden"
            />
            <button type="submit" aria-label="Search" className="flex w-10 items-center justify-center bg-primary text-white">
              <Search className="size-4" />
            </button>
          </form>
        </div>

        <nav className="border-t border-white/10 bg-white/5">
          <div className="mx-auto flex max-w-7xl items-center gap-6 overflow-x-auto px-4 py-2 text-xs font-medium whitespace-nowrap sm:text-sm">
            <Link href="/products" className={pathname === "/products" ? "text-primary font-semibold" : "text-white/85 hover:text-white"}>
              All Products
            </Link>
            {mockCategories.map((cat) => (
              <Link
                key={cat.id}
                href={`/products?category=${cat.slug}`}
                className="text-white/80 transition hover:text-white"
              >
                {cat.name}
              </Link>
            ))}
            <Link href="/account/membership" className="ml-auto inline-flex items-center gap-1 text-primary font-semibold hover:underline">
              <Crown className="size-3.5" /> Partner Membership
            </Link>
          </div>
        </nav>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="mt-16 bg-secondary text-white">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <BrandLogo tone="light" />
            <p className="mt-3 text-sm text-white/70">
              Multi-vendor marketplace powered by verified Indian sellers, transparent pricing, and a 3-level partner membership ecosystem.
            </p>
          </div>
          <div className="space-y-2 text-sm">
            <p className="font-semibold text-white">Marketplace</p>
            <Link href="/products" className="block text-white/75 hover:text-primary">All Products</Link>
            <Link href="/cart" className="block text-white/75 hover:text-primary">Shopping Cart</Link>
            <Link href="/account/wishlist" className="block text-white/75 hover:text-primary">Wishlist</Link>
          </div>
          <div className="space-y-2 text-sm">
            <p className="font-semibold text-white">Partner & Wallet</p>
            <Link href="/account/membership" className="block text-white/75 hover:text-primary">Membership Plans</Link>
            <Link href="/account/referrals" className="block text-white/75 hover:text-primary">Referral Dashboard</Link>
            <Link href="/account/wallet" className="block text-white/75 hover:text-primary">Wallet & Withdrawals</Link>
          </div>
          <div className="space-y-2 text-sm">
            <p className="font-semibold text-white">Portals</p>
            <Link href="/login" className="block text-white/75 hover:text-primary">Customer / Partner Login</Link>
            <Link href="/vendor" className="block text-white/75 hover:text-primary">Vendor Dashboard</Link>
            <Link href="/admin" className="block text-white/75 hover:text-primary">Admin Dashboard</Link>
          </div>
        </div>
        <div className="border-t border-white/10 py-4 text-center text-xs text-white/60">
          © 2026 Bzness Hub. Built for multi-vendor commerce.
        </div>
      </footer>
    </div>
  );
}
