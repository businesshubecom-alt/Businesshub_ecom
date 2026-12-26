"use client";

import { queryOptions, useQuery } from "@tanstack/react-query";
import { getDemoRole, getDemoSellerApplicationStatus, getDemoSellerApproved } from "./demo-session";
import { getActiveLocalUser, getLocalSellerById } from "./local-store";
import type { AppRole, Profile, SellerProfile } from "./types";

export type Role = AppRole;

/** The signed-in person with their profile, roles, store, cart and wishlist ids. null when signed out. */
export const meQuery = queryOptions({
  queryKey: ["me"],
  staleTime: 60_000,
  queryFn: async () => {
    const demoRole = getDemoRole();
    if (demoRole) {
      const isAdmin = demoRole === "admin";
      const isSeller = demoRole === "seller";
      const approvedSeller = isSeller || (demoRole === "customer" && getDemoSellerApproved());
      const storedSeller = approvedSeller ? getLocalSellerById("demo-seller") : null;
      const seller: SellerProfile | null = approvedSeller
        ? storedSeller ?? {
            id: "demo-seller",
            user_id: "demo-seller",
            seller_code: "DEMO-SELLER",
            store_name: "Bzness Hub Demo Store",
            store_description: "Demo marketplace store",
            logo_url: null,
            contact_email: "seller.demo@bznesshub.com",
            contact_phone: "9999999999",
            address: "Demo address",
            status: "active",
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          }
        : null;
      const profile: Profile = {
        id: `demo-${demoRole}`,
        full_name: `${demoRole === "admin" ? "Admin" : demoRole === "seller" ? "Seller" : "Customer"} Demo`,
        email: `${demoRole}.demo@bznesshub.com`,
        phone: "9999999999",
        avatar_url: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      return {
        id: `demo-${demoRole}`,
        email: `${demoRole}.demo@bznesshub.com`,
        profile,
        roles: isAdmin ? (["super_admin"] as Role[]) : isSeller ? (["seller"] as Role[]) : (["customer"] as Role[]),
        isAdmin,
        isSeller: approvedSeller,
        seller,
        cartId: demoRole === "customer" ? "00000000-0000-4000-8000-000000000001" : null,
        wishlistId: demoRole === "customer" ? "00000000-0000-4000-8000-000000000002" : null,
      };
    }

    const localUser = getActiveLocalUser();
    if (!localUser) return null;
    const isSeller = getDemoSellerApplicationStatus(localUser.id) === "approved";
    const profile: Profile = {
      id: localUser.id,
      full_name: localUser.full_name,
      email: localUser.email,
      phone: localUser.phone,
      avatar_url: null,
      created_at: localUser.created_at,
      updated_at: localUser.updated_at,
    };
    const seller: SellerProfile | null = isSeller
      ? getLocalSellerById(localUser.id) ?? {
          id: localUser.id,
          user_id: localUser.id,
          seller_code: `SELLER-${localUser.id.slice(-6).toUpperCase()}`,
          store_name: `${localUser.full_name}'s Store`,
          store_description: "Independent marketplace seller",
          logo_url: null,
          contact_email: localUser.email,
          contact_phone: localUser.phone,
          address: "",
          status: "active",
          created_at: localUser.created_at,
          updated_at: localUser.updated_at,
        }
      : null;

    return {
      id: localUser.id,
      email: localUser.email,
      profile,
      roles: (isSeller ? ["customer", "seller"] : ["customer"]) as Role[],
      isAdmin: false,
      isSeller,
      seller,
      cartId: `cart-${localUser.id}`,
      wishlistId: `wishlist-${localUser.id}`,
    };
  },
});

export type Me = NonNullable<Awaited<ReturnType<NonNullable<(typeof meQuery)["queryFn"]>>>>;

export const useMe = () => useQuery(meQuery);
