import { describe, expect, it } from "vitest";
import { validateNewOrder, type NewOrder } from "./orders";

const validOrder: NewOrder = {
  ownerId: "11111111-1111-4111-8111-111111111111",
  platform: "Marketplace",
  deliveryCompany: "Courier",
  bagModel: "Classic",
  orderDate: "2026-12-26",
  quantity: 3,
  returnedQuantity: 0,
  purchasePriceKopecks: 125_000,
  sellingPriceKopecks: 180_000,
  commissionKopecks: 0,
  status: "in_transit",
  notes: "",
};

describe("validateNewOrder", () => {
  it("accepts a valid order with integer kopeck prices", () => {
    expect(validateNewOrder(validOrder)).toEqual([]);
  });

  it("rejects fractional quantities and prices", () => {
    expect(validateNewOrder({
      ...validOrder,
      quantity: 1.5,
      purchasePriceKopecks: 100.5,
    })).toEqual(expect.arrayContaining([
      "Quantity must be a positive whole number.",
      "Purchase price must be a non-negative whole number of kopecks.",
    ]));
  });

  it("rejects a negative commission", () => {
    expect(validateNewOrder({ ...validOrder, commissionKopecks: -1 })).toContain("Commission must be a non-negative whole number of kopecks.");
  });

  it("rejects returned quantities above the original quantity", () => {
    expect(validateNewOrder({
      ...validOrder,
      returnedQuantity: 4,
    })).toContain("Returned quantity must be between zero and the order quantity.");
  });

  it("requires every unit to be returned for the returned status", () => {
    expect(validateNewOrder({
      ...validOrder,
      status: "returned",
      returnedQuantity: 2,
    })).toContain("A fully returned order must have all units marked as returned.");
  });

  it("rejects empty names and notes longer than 2000 characters", () => {
    const errors = validateNewOrder({
      ...validOrder,
      platform: " ",
      notes: "x".repeat(2001),
    });
    expect(errors).toContain("platform is required.");
    expect(errors).toContain("Notes must be 2000 characters or fewer.");
  });
});
