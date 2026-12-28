import { describe, expect, it } from "vitest";
import { calculateDashboardSummary, calculateOrderSummary } from "./finance";
import type { Order } from "./orders";

describe("calculateOrderSummary", () => {
  it("calculates totals in integer kopecks", () => {
    expect(calculateOrderSummary({
      quantity: 3,
      returnedQuantity: 1,
      purchasePriceKopecks: 125_000,
      sellingPriceKopecks: 180_000,
      commissionKopecks: 10_000,
    })).toEqual({
      retainedQuantity: 2,
      purchaseCostKopecks: 250_000,
      expectedRevenueKopecks: 360_000,
      commissionCostKopecks: 20_000,
      expectedProfitKopecks: 90_000,
    });
  });

  it("subtracts commission from revenue before calculating profit", () => {
    const result = calculateOrderSummary({ quantity: 1, returnedQuantity: 0, purchasePriceKopecks: 430_000, sellingPriceKopecks: 549_000, commissionKopecks: 49_000 });
    expect(result.expectedRevenueKopecks - result.commissionCostKopecks).toBe(500_000);
    expect(result.expectedProfitKopecks).toBe(70_000);
  });

  it("returns zero revenue and profit when all units are returned", () => {
    expect(calculateOrderSummary({
      quantity: 2,
      returnedQuantity: 2,
      purchasePriceKopecks: 50_000,
      sellingPriceKopecks: 75_000,
      commissionKopecks: 0,
    }).expectedProfitKopecks).toBe(0);
  });

  it("rejects returned quantities greater than ordered quantities", () => {
    expect(() => calculateOrderSummary({
      quantity: 1,
      returnedQuantity: 2,
      purchasePriceKopecks: 1,
      sellingPriceKopecks: 2,
      commissionKopecks: 0,
    })).toThrow("outside valid ranges");
  });

  it("rejects fractional quantities and prices", () => {
    expect(() => calculateOrderSummary({
      quantity: 1.5,
      returnedQuantity: 0,
      purchasePriceKopecks: 100,
      sellingPriceKopecks: 150,
      commissionKopecks: 0,
    })).toThrow("safe integers");
  });
});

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
  commissionKopecks: 0,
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
      makeOrder({ id: "pickup", status: "at_pickup_point" }),
      makeOrder({ id: "completed", status: "completed" }),
      makeOrder({ id: "partial", status: "completed", returnedQuantity: 1 }),
      makeOrder({ id: "returned", status: "returned", returnedQuantity: 3 }),
      makeOrder({ id: "cancelled", status: "cancelled" }),
    ]);

    expect(summary).toEqual({
      totalOrders: 7,
      completedOrders: 2,
      inTransitOrders: 2,
      returnedOrders: 2,
      pendingOrders: 1,
      capitalInTransitKopecks: 60_000,
      expectedProfitInTransitKopecks: 30_000,
      realizedProfitKopecks: 25_000,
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
