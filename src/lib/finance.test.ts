import { describe, expect, it } from "vitest";
import { calculateOrderSummary } from "./finance";

describe("calculateOrderSummary", () => {
  it("calculates totals in integer kopecks", () => {
    expect(calculateOrderSummary({
      quantity: 3,
      returnedQuantity: 1,
      purchasePriceKopecks: 125_000,
      sellingPriceKopecks: 180_000,
    })).toEqual({
      retainedQuantity: 2,
      purchaseCostKopecks: 250_000,
      expectedRevenueKopecks: 360_000,
      expectedProfitKopecks: 110_000,
    });
  });

  it("returns zero revenue and profit when all units are returned", () => {
    expect(calculateOrderSummary({
      quantity: 2,
      returnedQuantity: 2,
      purchasePriceKopecks: 50_000,
      sellingPriceKopecks: 75_000,
    }).expectedProfitKopecks).toBe(0);
  });

  it("rejects returned quantities greater than ordered quantities", () => {
    expect(() => calculateOrderSummary({
      quantity: 1,
      returnedQuantity: 2,
      purchasePriceKopecks: 1,
      sellingPriceKopecks: 2,
    })).toThrow("outside valid ranges");
  });

  it("rejects fractional quantities and prices", () => {
    expect(() => calculateOrderSummary({
      quantity: 1.5,
      returnedQuantity: 0,
      purchasePriceKopecks: 100,
      sellingPriceKopecks: 150,
    })).toThrow("safe integers");
  });
});
