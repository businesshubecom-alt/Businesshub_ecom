"use client";

import type { PricingCalculationResult } from "@/lib/product-pricing";
import { inr } from "@/utils/format";

export function SettlementBreakdownCard({ calc }: { calc: PricingCalculationResult }) {
  return (
    <div className="rounded-xl border border-secondary/15 bg-muted/30 p-4 text-sm">
      <div className="flex items-center justify-between border-b pb-2">
        <h4 className="font-semibold text-secondary">Bank Settlement Breakdown</h4>
        <span className="rounded-full bg-secondary/10 px-2 py-0.5 text-[11px] font-medium text-secondary">
          {calc.taxMode === "inclusive" ? "GST Inclusive" : "GST Exclusive"}
        </span>
      </div>

      <div className="mt-3 space-y-2 text-xs sm:text-sm">
        <div className="flex items-center justify-between">
          <span className="text-muted-foreground">MRP</span>
          <span className="font-medium text-secondary">{inr(calc.mrpPaise)}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-muted-foreground">Selling Price</span>
          <span className="font-semibold text-secondary">{inr(calc.sellingPricePaise)}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-muted-foreground">Discount</span>
          <span className="font-medium text-emerald-700">
            {calc.discountPercent > 0 ? `${calc.discountPercent}% (${inr(calc.discountPaise)})` : "0%"}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-muted-foreground">
            Applicable GST ({calc.gstPercent}%)
          </span>
          <span className="font-medium text-secondary">{inr(calc.gstAmountPaise)}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-muted-foreground">
            Marketplace Commission ({calc.commissionPercent}%)
          </span>
          <span className="font-medium text-destructive">− {inr(calc.commissionAmountPaise)}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-muted-foreground">
            TCS ({calc.tcsPercent}%) + TDS ({calc.tdsPercent}%)
          </span>
          <span className="font-medium text-destructive">
            − {inr(calc.tcsAmountPaise + calc.tdsAmountPaise)}
          </span>
        </div>
        <div className="flex items-center justify-between border-t border-dashed pt-2">
          <span className="font-semibold text-secondary">Customer Final Price</span>
          <span className="font-bold text-secondary">{inr(calc.finalPricePaise)}</span>
        </div>
        <div className="flex items-center justify-between rounded-lg bg-emerald-50 px-3 py-2">
          <span className="font-semibold text-emerald-900">Vendor Settlement Amount</span>
          <span className="text-base font-bold text-emerald-700">
            {inr(calc.vendorSettlementPaise)}
          </span>
        </div>
      </div>

      <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
        Estimated settlement per unit. Final amounts are always recalculated and verified authoritatively on the server according to current admin tax and commission settings.
      </p>
    </div>
  );
}
