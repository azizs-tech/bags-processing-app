import { describe, expect, it } from "vitest";
import { mapOrderRow } from "./supabase-order-repository";

describe("mapOrderRow", () => {
  it("maps Supabase snake_case rows to the app order model and preserves kopecks", () => {
    expect(mapOrderRow({
      id: "order-1",
      owner_id: "user-1",
      platform: "Avito",
      delivery_company: "CDEK",
      bag_model: "Classic",
      order_date: "2026-12-26",
      quantity: 2,
      returned_quantity: 0,
      purchase_price_kopecks: "125050",
      selling_price_kopecks: "180075",
      commission_kopecks: "0",
      commission_kopecks: "49000",
      status: "pending",
      notes: "",
      created_at: "2026-12-26T10:00:00.000Z",
      updated_at: "2026-12-26T10:00:00.000Z",
    })).toEqual({
      id: "order-1",
      ownerId: "user-1",
      platform: "Avito",
      deliveryCompany: "CDEK",
      bagModel: "Classic",
      orderDate: "2026-12-26",
      quantity: 2,
      returnedQuantity: 0,
      purchasePriceKopecks: 125050,
      sellingPriceKopecks: 180075,
      commissionKopecks: 49000,
      status: "pending",
      notes: "",
      createdAt: "2026-12-26T10:00:00.000Z",
      updatedAt: "2026-12-26T10:00:00.000Z",
    });
  });

  it("rejects prices that cannot be represented exactly as JavaScript safe integers", () => {
    expect(() => mapOrderRow({
      id: "order-1",
      owner_id: "user-1",
      platform: "Avito",
      delivery_company: "CDEK",
      bag_model: "Classic",
      order_date: "2026-12-26",
      quantity: 2,
      returned_quantity: 0,
      purchase_price_kopecks: "9007199254740992",
      selling_price_kopecks: "180075",
      status: "pending",
      notes: "",
      created_at: "2026-12-26T10:00:00.000Z",
      updated_at: "2026-12-26T10:00:00.000Z",
    })).toThrow("outside the safe supported range");
  });
});
