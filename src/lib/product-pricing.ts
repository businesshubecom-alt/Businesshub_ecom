export type TaxMode = "inclusive" | "exclusive";

export interface PricingCalculationInput {
  mrpPaise: number;
  sellingPricePaise: number;
  gstPercent: number;
  taxMode: TaxMode;
  commissionPercent: number;
  tcsPercent: number;
  tdsPercent: number;
}

export interface PricingCalculationResult {
  mrpPaise: number;
  sellingPricePaise: number;
  discountPaise: number;
  discountPercent: number;
  taxMode: TaxMode;
  taxableValuePaise: number;
  gstPercent: number;
  gstAmountPaise: number;
  finalPricePaise: number;
  commissionPercent: number;
  commissionAmountPaise: number;
  tcsPercent: number;
  tcsAmountPaise: number;
  tdsPercent: number;
  tdsAmountPaise: number;
  vendorSettlementPaise: number;
}

export function calculateProductPricing(input: PricingCalculationInput): PricingCalculationResult {
  const mrpPaise = Math.max(0, Math.round(Number(input.mrpPaise) || 0));
  const sellingPricePaise = Math.max(0, Math.round(Number(input.sellingPricePaise) || 0));
  const gstPercent = Math.max(0, Math.min(100, Number(input.gstPercent) || 0));
  const commissionPercent = Math.max(0, Math.min(100, Number(input.commissionPercent) || 0));
  const tcsPercent = Math.max(0, Math.min(100, Number(input.tcsPercent) || 0));
  const tdsPercent = Math.max(0, Math.min(100, Number(input.tdsPercent) || 0));
  const taxMode: TaxMode = input.taxMode === "exclusive" ? "exclusive" : "inclusive";

  const discountPaise = mrpPaise > sellingPricePaise ? mrpPaise - sellingPricePaise : 0;
  const discountPercent =
    mrpPaise > 0 && discountPaise > 0
      ? Math.round((discountPaise / mrpPaise) * 10000) / 100
      : 0;

  let taxableValuePaise: number;
  let gstAmountPaise: number;
  let finalPricePaise: number;

  if (taxMode === "inclusive") {
    finalPricePaise = sellingPricePaise;
    taxableValuePaise =
      gstPercent > 0 ? Math.round(sellingPricePaise / (1 + gstPercent / 100)) : sellingPricePaise;
    gstAmountPaise = sellingPricePaise - taxableValuePaise;
  } else {
    taxableValuePaise = sellingPricePaise;
    gstAmountPaise = Math.round((sellingPricePaise * gstPercent) / 100);
    finalPricePaise = sellingPricePaise + gstAmountPaise;
  }

  const commissionAmountPaise = Math.round((sellingPricePaise * commissionPercent) / 100);
  const tcsAmountPaise = Math.round((taxableValuePaise * tcsPercent) / 100);
  const tdsAmountPaise = Math.round((taxableValuePaise * tdsPercent) / 100);
  const vendorSettlementPaise = Math.max(
    0,
    sellingPricePaise - commissionAmountPaise - tcsAmountPaise - tdsAmountPaise,
  );

  return {
    mrpPaise,
    sellingPricePaise,
    discountPaise,
    discountPercent,
    taxMode,
    taxableValuePaise,
    gstPercent,
    gstAmountPaise,
    finalPricePaise,
    commissionPercent,
    commissionAmountPaise,
    tcsPercent,
    tcsAmountPaise,
    tdsPercent,
    tdsAmountPaise,
    vendorSettlementPaise,
  };
}

export function generateProductSlug(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
}

export function generateSkuCandidate(name: string, categorySlug?: string): string {
  const catPart = (categorySlug ?? "GEN").replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 3) || "GEN";
  const namePart =
    name
      .replace(/[^a-zA-Z0-9\s]/g, "")
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w.slice(0, 3).toUpperCase())
      .join("") || "PRD";
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `BH-${catPart}-${namePart}-${rand}`;
}
