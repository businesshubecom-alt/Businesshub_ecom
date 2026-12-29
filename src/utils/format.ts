import type { WalletBucketKey } from "@/types";

export const inr = (paise: number): string =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: paise % 100 === 0 ? 0 : 2,
  }).format(paise / 100);

export const salePrice = (pricePaise: number, discountPercent: number): number =>
  Math.round((pricePaise * (100 - discountPercent)) / 100);

export const rupeesToPaise = (value: string | number): number =>
  Math.round(Number(value) * 100);

export const fmtDate = (value: string | null | undefined): string =>
  value
    ? new Date(value).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "Asia/Kolkata",
      })
    : "—";

export const fmtDateTime = (value: string | null | undefined): string =>
  value
    ? new Date(value).toLocaleString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "Asia/Kolkata",
      })
    : "—";

export const statusLabel = (s: string): string =>
  s.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());

export const errMsg = (error: unknown): string => {
  if (typeof error === "object" && error !== null) {
    const maybeAxios = error as { response?: { data?: { message?: string } }; message?: string };
    if (maybeAxios.response?.data?.message) return maybeAxios.response.data.message;
    if (maybeAxios.message) return maybeAxios.message;
  }
  return error instanceof Error ? error.message : "Something went wrong";
};

export const WALLET_BUCKET_LABELS: Record<WalletBucketKey, string> = {
  customerFunded: "Customer-Funded Wallet",
  referralReward: "Referral Reward Balance (₹50 Restricted)",
  lockedCommission: "Locked Membership Commissions",
  withdrawableCommission: "Withdrawable Membership Commissions",
  vendorEarnings: "Vendor Earnings",
  pendingSettlements: "Pending Settlements",
};
