import type { Vendor, VendorAccountStatus, VendorKycStatus } from "@/types";

export function maskAccountNumber(accountNumber: string): string {
  const digits = accountNumber.replace(/\D/g, "");
  if (digits.length <= 4) return digits;
  return `XXXX XXXX ${digits.slice(-4)}`;
}

export function maskPanNumber(pan: string | null | undefined): string | null {
  if (!pan) return null;
  const trimmed = pan.trim().toUpperCase();
  if (trimmed.length < 4) return "****";
  return `${trimmed.slice(0, 2)}******${trimmed.slice(-2)}`;
}

export function normalizeVendorAccountStatus(raw: Record<string, unknown>): VendorAccountStatus {
  const accountStatus = String(raw["accountStatus"] ?? "pending_kyc");
  const approvalStatus = String(raw["approvalStatus"] ?? "pending_kyc");

  if (accountStatus === "suspended") return "suspended";
  if (accountStatus === "inactive") return "inactive";
  if (accountStatus === "approved" || (accountStatus === "active" && approvalStatus === "approved")) {
    return "approved";
  }
  if (accountStatus === "rejected" || approvalStatus === "rejected") return "rejected";
  if (accountStatus === "under_review" || approvalStatus === "under_review") return "under_review";
  return "pending_kyc";
}

export function normalizeVendorKycStatus(raw: Record<string, unknown>): VendorKycStatus {
  const kycStatus = String(raw["kycStatus"] ?? "");
  if (
    kycStatus === "not_submitted" ||
    kycStatus === "pending_kyc" ||
    kycStatus === "under_review" ||
    kycStatus === "approved" ||
    kycStatus === "rejected"
  ) {
    return kycStatus;
  }
  const approvalStatus = String(raw["approvalStatus"] ?? "");
  if (approvalStatus === "approved") return "approved";
  if (approvalStatus === "rejected") return "rejected";
  if (approvalStatus === "under_review") return "under_review";
  return "pending_kyc";
}

export function isVendorApprovedAndActive(raw: Record<string, unknown>): boolean {
  const status = normalizeVendorAccountStatus(raw);
  return status === "approved";
}

export function sanitizeVendorForClient(
  raw: Record<string, unknown>,
  options?: { includeFullPan?: boolean },
): Vendor {
  const { _id: _ignored, ...rest } = raw;
  void _ignored;
  const normalizedAccountStatus = normalizeVendorAccountStatus(raw);
  const normalizedKycStatus = normalizeVendorKycStatus(raw);
  const rawPan = (raw["panNumber"] as string | null) ?? null;

  const approvalHistory = Array.isArray(raw["approvalHistory"])
    ? (raw["approvalHistory"] as NonNullable<Vendor["approvalHistory"]>)
    : [];

  return {
    ...(rest as unknown as Vendor),
    accountStatus: normalizedAccountStatus,
    kycStatus: normalizedKycStatus,
    panNumber: options?.includeFullPan ? rawPan : maskPanNumber(rawPan),
    kycDocuments: Array.isArray(raw["kycDocuments"]) ? (raw["kycDocuments"] as Vendor["kycDocuments"]) : [],
    approvalHistory,
  };
}

const rateBuckets = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(key: string, maxRequests = 15, windowMs = 60_000): boolean {
  const now = Date.now();
  const bucket = rateBuckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (bucket.count >= maxRequests) return false;
  bucket.count += 1;
  return true;
}

export function getClientIp(req: Request): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "local"
  );
}
