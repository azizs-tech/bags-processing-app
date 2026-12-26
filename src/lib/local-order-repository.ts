import type { NewOrder, Order, OrderChanges, OrderRepository } from "./orders";

const STORAGE_KEY = "bagflow-orders-v1";

type OrderStore = Pick<Storage, "getItem" | "setItem">;

function readOrders(storage: OrderStore): Order[] {
  const raw = storage.getItem(STORAGE_KEY);
  if (!raw) return [];

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as Order[];
  } catch {
    return [];
  }
}

/** Browser-only persistence for the single-user MVP. Replace with an authenticated
 * server repository before enabling shared accounts or cross-device access. */
export class LocalOrderRepository implements OrderRepository {
  constructor(private readonly storage: OrderStore) {}

  async list(ownerId: string): Promise<Order[]> {
    return readOrders(this.storage)
      .filter((order) => order.ownerId === ownerId)
      .sort((a, b) => b.orderDate.localeCompare(a.orderDate) ||
        b.createdAt.localeCompare(a.createdAt));
  }

  async get(ownerId: string, orderId: string): Promise<Order | null> {
    return (await this.list(ownerId)).find((order) => order.id === orderId) ?? null;
  }

  async create(order: NewOrder): Promise<Order> {
    const now = new Date().toISOString();
    const created: Order = {
      ...order,
      id: globalThis.crypto.randomUUID(),
      createdAt: now,
      updatedAt: now,
    };
    this.storage.setItem(STORAGE_KEY, JSON.stringify([...readOrders(this.storage), created]));
    return created;
  }

  async update(ownerId: string, orderId: string, changes: OrderChanges): Promise<Order> {
    const all = readOrders(this.storage);
    const index = all.findIndex((order) => order.id === orderId && order.ownerId === ownerId);
    if (index < 0) throw new Error("Order not found.");

    const updated: Order = { ...all[index], ...changes, ownerId, updatedAt: new Date().toISOString() };
    all[index] = updated;
    this.storage.setItem(STORAGE_KEY, JSON.stringify(all));
    return updated;
  }

  async delete(ownerId: string, orderId: string): Promise<void> {
    const all = readOrders(this.storage);
    const exists = all.some((order) => order.id === orderId && order.ownerId === ownerId);
    if (!exists) throw new Error("Order not found.");
    this.storage.setItem(
      STORAGE_KEY,
      JSON.stringify(all.filter((order) => !(order.id === orderId && order.ownerId === ownerId))),
    );
  }
}

export function createBrowserOrderRepository(): LocalOrderRepository {
  if (typeof window === "undefined") {
    throw new Error("Local order storage is available only in the browser.");
  }
  return new LocalOrderRepository(window.localStorage);
}
