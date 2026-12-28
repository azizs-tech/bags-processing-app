export const ORDER_STATUSES = [
  "pending",
  "in_transit",
  "at_pickup_point",
  "completed",
  "returned",
  "cancelled",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export type Order = {
  id: string;
  ownerId: string;
  platform: string;
  deliveryCompany: string;
  bagModel: string;
  orderDate: string;
  quantity: number;
  returnedQuantity: number;
  purchasePriceKopecks: number;
  sellingPriceKopecks: number;
  commissionKopecks: number;
  status: OrderStatus;
  notes: string;
  createdAt: string;
  updatedAt: string;
};

export type NewOrder = Omit<Order, "id" | "createdAt" | "updatedAt">;
export type OrderChanges = Partial<Omit<NewOrder, "ownerId">>;

/** A persistence boundary. Implementations must always scope reads and writes to the authenticated owner. */
export interface OrderRepository {
  list(ownerId: string): Promise<Order[]>;
  get(ownerId: string, orderId: string): Promise<Order | null>;
  create(order: NewOrder): Promise<Order>;
  update(ownerId: string, orderId: string, changes: OrderChanges): Promise<Order>;
  delete(ownerId: string, orderId: string): Promise<void>;
}

export function validateNewOrder(order: NewOrder): string[] {
  const errors: string[] = [];
  const requiredText: Array<[string, string, number]> = [
    ["platform", order.platform, 120],
    ["delivery company", order.deliveryCompany, 120],
    ["bag model", order.bagModel, 160],
  ];

  for (const [label, value, maxLength] of requiredText) {
    if (!value.trim()) errors.push(`${label} is required.`);
    else if (value.trim().length > maxLength) {
      errors.push(`${label} must be ${maxLength} characters or fewer.`);
    }
  }

  const parsedDate = new Date(`${order.orderDate}T00:00:00Z`);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(order.orderDate) ||
    Number.isNaN(parsedDate.getTime()) ||
    parsedDate.toISOString().slice(0, 10) !== order.orderDate
  ) {
    errors.push("Order date must be a valid YYYY-MM-DD date.");
  }

  if (!Number.isSafeInteger(order.quantity) || order.quantity <= 0) {
    errors.push("Quantity must be a positive whole number.");
  }
  if (!Number.isSafeInteger(order.returnedQuantity) ||
      order.returnedQuantity < 0 ||
      order.returnedQuantity > order.quantity) {
    errors.push("Returned quantity must be between zero and the order quantity.");
  }

  for (const [label, value] of [
    ["Purchase price", order.purchasePriceKopecks],
    ["Selling price", order.sellingPriceKopecks],
    ["Commission", order.commissionKopecks],
  ] as const) {
    if (!Number.isSafeInteger(value) || value < 0) {
      errors.push(`${label} must be a non-negative whole number of kopecks.`);
    }
  }

  if (!ORDER_STATUSES.includes(order.status)) errors.push("Order status is invalid.");
  if (order.status === "returned" && order.returnedQuantity !== order.quantity) {
    errors.push("A fully returned order must have all units marked as returned.");
  }
  if (order.notes.length > 2000) errors.push("Notes must be 2000 characters or fewer.");

  return errors;
}

/** Status changes are intentionally one-way; a return is recorded separately. */
export function getAvailableStatusTransitions(status: OrderStatus): OrderStatus[] {
  switch (status) {
    case "pending":
      return ["in_transit", "cancelled"];
    case "in_transit":
      // Pickup point is an optional intermediate stage; orders can still be completed directly.
      return ["at_pickup_point", "completed", "cancelled"];
    case "at_pickup_point":
      return ["completed", "cancelled"];
    case "completed":
    case "returned":
    case "cancelled":
      return [];
  }
}

/** Move an order through its operational lifecycle without editing return totals. */
export function transitionOrderStatus(order: Order, nextStatus: OrderStatus): Order {
  if (!getAvailableStatusTransitions(order.status).includes(nextStatus)) {
    throw new Error(`Cannot change an order from ${order.status.replace("_", " ")} to ${nextStatus.replace("_", " ")}.`);
  }

  return { ...order, status: nextStatus, updatedAt: new Date().toISOString() };
}

/** Record one return event as a quantity. The original order quantity is never changed. */
export function recordOrderReturn(order: Order, quantity: number): Order {
  if (order.status !== "completed") {
    throw new Error("Only completed orders can receive a return.");
  }
  if (!Number.isSafeInteger(quantity) || quantity <= 0) {
    throw new Error("Return quantity must be a positive whole number.");
  }

  const remaining = order.quantity - order.returnedQuantity;
  if (quantity > remaining) {
    throw new Error(`You can return at most ${remaining} more unit(s).`);
  }

  const returnedQuantity = order.returnedQuantity + quantity;
  return {
    ...order,
    returnedQuantity,
    status: returnedQuantity === order.quantity ? "returned" : "completed",
    updatedAt: new Date().toISOString(),
  };
}
