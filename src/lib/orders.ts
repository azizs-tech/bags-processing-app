export const ORDER_STATUSES = [
  "pending",
  "in_transit",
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
