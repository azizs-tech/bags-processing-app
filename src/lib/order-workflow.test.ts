import { describe, expect, it } from "vitest";
import {
  getAvailableStatusTransitions,
  recordOrderReturn,
  transitionOrderStatus,
  type Order,
} from "./orders";

const order: Order = {
  id: "order-1",
  ownerId: "owner-1",
  platform: "Marketplace",
  deliveryCompany: "Courier",
  bagModel: "Classic",
  orderDate: "2026-12-26",
  quantity: 5,
  returnedQuantity: 0,
  purchasePriceKopecks: 100_000,
  sellingPriceKopecks: 150_000,
  commissionKopecks: 0,
  status: "completed",
  notes: "",
  createdAt: "2026-12-26T10:00:00.000Z",
  updatedAt: "2026-12-26T10:00:00.000Z",
};

describe("order status workflow", () => {
  it("keeps in-transit and allows either direct completion or the optional pickup-point stage", () => {
    expect(getAvailableStatusTransitions("pending")).toEqual(["in_transit", "cancelled"]);
    expect(getAvailableStatusTransitions("in_transit")).toEqual(["at_pickup_point", "completed", "cancelled"]);
    expect(getAvailableStatusTransitions("at_pickup_point")).toEqual(["completed", "cancelled"]);
    expect(getAvailableStatusTransitions("completed")).toEqual([]);
    expect(getAvailableStatusTransitions("returned")).toEqual([]);
    expect(getAvailableStatusTransitions("cancelled")).toEqual([]);
  });

  it("changes status without changing order quantities", () => {
    const moved = transitionOrderStatus({ ...order, status: "pending" }, "in_transit");
    expect(moved.status).toBe("in_transit");
    expect(moved.quantity).toBe(5);
    expect(moved.returnedQuantity).toBe(0);
    expect(moved.updatedAt).not.toBe(order.updatedAt);
  });

  it("allows an in-transit order to be completed without passing through pickup point", () => {
    const completed = transitionOrderStatus({ ...order, status: "in_transit" }, "completed");
    expect(completed.status).toBe("completed");
  });

  it("rejects skipped or terminal status transitions", () => {
    expect(() => transitionOrderStatus({ ...order, status: "pending" }, "completed"))
      .toThrow("Cannot change an order");
    expect(() => transitionOrderStatus(order, "cancelled"))
      .toThrow("Cannot change an order");
  });
});

describe("partial returns", () => {
  it("records a partial return without reducing original quantity", () => {
    const updated = recordOrderReturn(order, 2);
    expect(updated.quantity).toBe(5);
    expect(updated.returnedQuantity).toBe(2);
    expect(updated.status).toBe("completed");
  });

  it("accumulates returns and marks the order returned only when all units are returned", () => {
    const partial = recordOrderReturn(order, 2);
    const complete = recordOrderReturn(partial, 3);
    expect(complete.quantity).toBe(5);
    expect(complete.returnedQuantity).toBe(5);
    expect(complete.status).toBe("returned");
  });

  it("rejects zero, negative, fractional, and excessive return quantities", () => {
    for (const quantity of [0, -1, 1.5, Number.NaN]) {
      expect(() => recordOrderReturn(order, quantity)).toThrow("positive whole number");
    }
    expect(() => recordOrderReturn(order, 6)).toThrow("at most 5 more");
  });

  it("allows returns only after an order is completed", () => {
    expect(() => recordOrderReturn({ ...order, status: "in_transit" }, 1))
      .toThrow("Only completed orders");
    expect(() => recordOrderReturn({ ...order, status: "returned", returnedQuantity: 5 }, 1))
      .toThrow("Only completed orders");
  });

  it("prevents returns beyond the remaining quantity after earlier returns", () => {
    const partial = recordOrderReturn(order, 4);
    expect(() => recordOrderReturn(partial, 2)).toThrow("at most 1 more");
  });
});
