export type MoneySummaryInput = {
  quantity: number;
  returnedQuantity: number;
  purchasePriceKopecks: number;
  sellingPriceKopecks: number;
};

export type MoneySummary = {
  retainedQuantity: number;
  purchaseCostKopecks: number;
  expectedRevenueKopecks: number;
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
  ];

  if (!values.every(Number.isSafeInteger)) {
    throw new Error("Order quantities and prices must be safe integers.");
  }

  if (
    input.quantity < 0 ||
    input.returnedQuantity < 0 ||
    input.returnedQuantity > input.quantity ||
    input.purchasePriceKopecks < 0 ||
    input.sellingPriceKopecks < 0
  ) {
    throw new Error("Order quantities and prices are outside valid ranges.");
  }

  const retainedQuantity = input.quantity - input.returnedQuantity;
  const purchaseCostKopecks = retainedQuantity * input.purchasePriceKopecks;
  const expectedRevenueKopecks = retainedQuantity * input.sellingPriceKopecks;

  if (
    !Number.isSafeInteger(purchaseCostKopecks) ||
    !Number.isSafeInteger(expectedRevenueKopecks)
  ) {
    throw new Error("Calculated totals exceed the safe integer range.");
  }

  return {
    retainedQuantity,
    purchaseCostKopecks,
    expectedRevenueKopecks,
    expectedProfitKopecks: expectedRevenueKopecks - purchaseCostKopecks,
  };
}
