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


import { calculateDashboardSummary } from "./finance";
import type { Order } from "./orders";

const makeOrder = (overrides: Partial<Order> = {}): Order => ({
  id: "order-1",
  ownerId: "owner-1",
  platform: "Marketplace",
  deliveryCompany: "Courier",
  bagModel: "Classic",
  orderDate: "2026-12-26",
  quantity: 3,
  returnedQuantity: 0,
  purchasePriceKopecks: 10_000,
  sellingPriceKopecks: 15_000,
  status: "pending",
  notes: "",
  createdAt: "2026-12-26T10:00:00.000Z",
  updatedAt: "2026-12-26T10:00:00.000Z",
  ...overrides,
});

describe("calculateDashboardSummary", () => {
  it("reconciles order counts and in-transit capital with order records", () => {
    const summary = calculateDashboardSummary([
      makeOrder({ id: "pending" }),
      makeOrder({ id: "transit", status: "in_transit" }),
      makeOrder({ id: "completed", status: "completed" }),
      makeOrder({ id: "partial", status: "completed", returnedQuantity: 1 }),
      makeOrder({ id: "returned", status: "returned", returnedQuantity: 3 }),
      makeOrder({ id: "cancelled", status: "cancelled" }),
    ]);

    expect(summary).toEqual({
      totalOrders: 6,
      completedOrders: 2,
      inTransitOrders: 1,
      returnedOrders: 2,
      pendingOrders: 1,
      capitalInTransitKopecks: 30_000,
      expectedProfitInTransitKopecks: 15_000,
      realizedProfitKopecks: 40_000,
    });
  });

  it("excludes returned units from realized profit", () => {
    const summary = calculateDashboardSummary([
      makeOrder({ status: "completed", quantity: 4, returnedQuantity: 2 }),
    ]);
    expect(summary.realizedProfitKopecks).toBe(10_000);
  });

  it("returns zeroes for an empty order list", () => {
    expect(calculateDashboardSummary([])).toEqual({
      totalOrders: 0,
      completedOrders: 0,
      inTransitOrders: 0,
      returnedOrders: 0,
      pendingOrders: 0,
      capitalInTransitKopecks: 0,
      expectedProfitInTransitKopecks: 0,
      realizedProfitKopecks: 0,
    });
  });
});
