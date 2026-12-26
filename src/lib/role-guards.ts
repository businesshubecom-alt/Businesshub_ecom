export type AppRole = "super_admin" | "seller" | "customer";

export function canAccessRole(roles: readonly AppRole[], required: "seller" | "super_admin") {
  if (required === "super_admin") return roles.includes("super_admin");
  return roles.includes("seller");
}

