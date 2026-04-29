import type { FlashDeal } from "@/lib/types";

type SmartSuggestionInput = {
  originalPrice: number;
  timeToExpiryMs: number;
  totalShelfLifeMs: number;
  demandScore: number;
};

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function getMockDemandScore(history: FlashDeal[]): number {
  if (history.length === 0) return 0.5;

  const recent = history.slice(0, 20);
  const soldOutCount = recent.filter((deal) => deal.status === "sold_out").length;
  const soldOutRatio = soldOutCount / recent.length;
  const avgDiscount = recent.reduce((sum, deal) => sum + (deal.discountPercent || 0), 0) / recent.length;

  // Mock demand score: blend sell-through and discount competitiveness.
  const discountSignal = clamp(avgDiscount / 100, 0, 1);
  return clamp(soldOutRatio * 0.7 + discountSignal * 0.3, 0, 1);
}

export function getSmartDiscountSuggestion({
  originalPrice,
  timeToExpiryMs,
  totalShelfLifeMs,
  demandScore,
}: SmartSuggestionInput): number {
  const safeOriginal = Math.max(0, originalPrice);
  const shelfLife = Math.max(1, totalShelfLifeMs);
  const ratio = clamp(timeToExpiryMs / shelfLife, 0, 1);

  // Weighted linear regression baseline requested by product spec.
  const baselinePrice = safeOriginal * (0.5 + 0.4 * ratio);

  // Demand adjustment: higher demand allows a slightly higher suggested price.
  const demandAdjustmentFactor = 0.95 + clamp(demandScore, 0, 1) * 0.1;
  const adjustedPrice = baselinePrice * demandAdjustmentFactor;

  return Number(clamp(adjustedPrice, 0, safeOriginal).toFixed(2));
}

