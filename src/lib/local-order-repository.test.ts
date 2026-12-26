import { beforeEach, describe, expect, it } from "vitest";
import { LocalOrderRepository } from "./local-order-repository";
import type { NewOrder } from "./orders";

class MemoryStorage {
  private values = new Map<string, string>();
  getItem(key: string) { return this.values.get(key) ?? null; }
  setItem(key: string, value: string) { this.values.set(key, value); }
}

const sample: NewOrder = {
  ownerId: "owner-a",
  platform: "Marketplace",
  deliveryCompany: "Courier",
  bagModel: "Classic",
  orderDate: "2026-12-26",
  quantity: 2,
  returnedQuantity: 0,
  purchasePriceKopecks: 100_000,
  sellingPriceKopecks: 150_000,
  commissionKopecks: 0,
  status: "pending",
  notes: "",
};

describe("LocalOrderRepository", () => {
  let repository: LocalOrderRepository;
  beforeEach(() => {
    repository = new LocalOrderRepository(new MemoryStorage());
  });

  it("creates and lists orders only for the requested owner", async () => {
    const created = await repository.create(sample);
    await repository.create({ ...sample, ownerId: "owner-b", platform: "Other" });

    expect(created.id).toBeTruthy();
    expect((await repository.list("owner-a")).map((order) => order.platform))
      .toEqual(["Marketplace"]);
    expect(await repository.get("owner-b", created.id)).toBeNull();
  });

  it("updates an order while preserving its owner and identity", async () => {
    const created = await repository.create(sample);
    const updated = await repository.update("owner-a", created.id, { quantity: 4 });

    expect(updated.id).toBe(created.id);
    expect(updated.ownerId).toBe("owner-a");
    expect(updated.quantity).toBe(4);
  });

  it("does not allow another owner to update or delete an order", async () => {
    const created = await repository.create(sample);

    await expect(repository.update("owner-b", created.id, { quantity: 5 }))
      .rejects.toThrow("Order not found");
    await expect(repository.delete("owner-b", created.id))
      .rejects.toThrow("Order not found");
    expect(await repository.get("owner-a", created.id)).not.toBeNull();
  });

  it("deletes an order for its owner", async () => {
    const created = await repository.create(sample);
    await repository.delete("owner-a", created.id);
    expect(await repository.list("owner-a")).toEqual([]);
  });
});
