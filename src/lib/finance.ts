export type MoneySummaryInput = {
  quantity: number;
  returnedQuantity: number;
  purchasePriceKopecks: number;
  sellingPriceKopecks: number;
  commissionKopecks: number;
};

export type MoneySummary = {
  retainedQuantity: number;
  purchaseCostKopecks: number;
  expectedRevenueKopecks: number;
  commissionCostKopecks: number;
  expectedProfitKopecks: number;
};

/** Calculates remaining-unit economics using integer kopecks. */
export function calculateOrderSummary(
  input: MoneySummaryInput,
): MoneySummary {
  const values = [
    input.quantity,
    input.returnedQuantity,
    input.purchasePriceKopecks,
    input.sellingPriceKopecks,
    input.commissionKopecks,
  ];

  if (!values.every(Number.isSafeInteger)) {
    throw new Error("Order quantities and prices must be safe integers.");
  }

  if (
    input.quantity < 0 ||
    input.returnedQuantity < 0 ||
    input.returnedQuantity > input.quantity ||
    input.purchasePriceKopecks < 0 ||
    input.sellingPriceKopecks < 0 ||
    input.commissionKopecks < 0
  ) {
    throw new Error("Order quantities and prices are outside valid ranges.");
  }

  const retainedQuantity = input.quantity - input.returnedQuantity;
  const purchaseCostKopecks = retainedQuantity * input.purchasePriceKopecks;
  const expectedRevenueKopecks = retainedQuantity * input.sellingPriceKopecks;
  const commissionCostKopecks = retainedQuantity * input.commissionKopecks;

  if (
    !Number.isSafeInteger(purchaseCostKopecks) ||
    !Number.isSafeInteger(expectedRevenueKopecks) ||
    !Number.isSafeInteger(commissionCostKopecks)
  ) {
    throw new Error("Calculated totals exceed the safe integer range.");
  }

  return {
    retainedQuantity,
    purchaseCostKopecks,
    expectedRevenueKopecks,
    commissionCostKopecks,
    expectedProfitKopecks: expectedRevenueKopecks - commissionCostKopecks - purchaseCostKopecks,
  };
}


import type { Order } from "./orders";

export type DashboardSummary = {
  totalOrders: number;
  completedOrders: number;
  inTransitOrders: number;
  returnedOrders: number;
  pendingOrders: number;
  capitalInTransitKopecks: number;
  expectedProfitInTransitKopecks: number;
  realizedProfitKopecks: number;
};

/** Aggregate order records into dashboard metrics using exact kopeck arithmetic. */
export function calculateDashboardSummary(orders: readonly Order[]): DashboardSummary {
  const summary: DashboardSummary = {
    totalOrders: orders.length,
    completedOrders: 0,
    inTransitOrders: 0,
    returnedOrders: 0,
    pendingOrders: 0,
    capitalInTransitKopecks: 0,
    expectedProfitInTransitKopecks: 0,
    realizedProfitKopecks: 0,
  };

  for (const order of orders) {
    const totals = calculateOrderSummary(order);

    if (order.status === "pending") summary.pendingOrders += 1;
    if (order.status === "completed") summary.completedOrders += 1;
    if (order.status === "in_transit" || order.status === "at_pickup_point") {
      summary.inTransitOrders += 1;
      summary.capitalInTransitKopecks += totals.purchaseCostKopecks;
      summary.expectedProfitInTransitKopecks += totals.expectedProfitKopecks;
    }
    if (order.returnedQuantity > 0) summary.returnedOrders += 1;
    if (order.status === "completed" || order.status === "returned") {
      summary.realizedProfitKopecks += totals.expectedProfitKopecks;
    }
  }

  const monetaryTotals = [
    summary.capitalInTransitKopecks,
    summary.expectedProfitInTransitKopecks,
    summary.realizedProfitKopecks,
  ];
  if (!monetaryTotals.every(Number.isSafeInteger)) {
    throw new Error("Dashboard totals exceed the safe integer range.");
  }

  return summary;
}
