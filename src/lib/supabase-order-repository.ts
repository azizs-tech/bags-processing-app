import type { SupabaseClient } from "@supabase/supabase-js";
import type { NewOrder, Order, OrderChanges, OrderRepository, OrderStatus } from "./orders";

type OrderRow = {
  id: string;
  owner_id: string;
  platform: string;
  delivery_company: string;
  bag_model: string;
  order_date: string;
  quantity: number;
  returned_quantity: number;
  purchase_price_kopecks: number | string;
  selling_price_kopecks: number | string;
  commission_kopecks: number | string;
  status: OrderStatus;
  notes: string;
  created_at: string;
  updated_at: string;
};

function safeKopecks(value: number | string): number {
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 0) {
    throw new Error("An order price is outside the safe supported range.");
  }
  return parsed;
}

export function mapOrderRow(row: OrderRow): Order {
  return {
    id: row.id,
    ownerId: row.owner_id,
    platform: row.platform,
    deliveryCompany: row.delivery_company,
    bagModel: row.bag_model,
    orderDate: row.order_date,
    quantity: row.quantity,
    returnedQuantity: row.returned_quantity,
    purchasePriceKopecks: safeKopecks(row.purchase_price_kopecks),
    sellingPriceKopecks: safeKopecks(row.selling_price_kopecks),
    commissionKopecks: safeKopecks(row.commission_kopecks),
    status: row.status,
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function toDatabase(order: NewOrder | OrderChanges) {
  const row: Record<string, unknown> = {};
  if ("ownerId" in order && order.ownerId !== undefined) row.owner_id = order.ownerId;
  if ("platform" in order && order.platform !== undefined) row.platform = order.platform;
  if ("deliveryCompany" in order && order.deliveryCompany !== undefined) row.delivery_company = order.deliveryCompany;
  if ("bagModel" in order && order.bagModel !== undefined) row.bag_model = order.bagModel;
  if ("orderDate" in order && order.orderDate !== undefined) row.order_date = order.orderDate;
  if ("quantity" in order && order.quantity !== undefined) row.quantity = order.quantity;
  if ("returnedQuantity" in order && order.returnedQuantity !== undefined) row.returned_quantity = order.returnedQuantity;
  if ("purchasePriceKopecks" in order && order.purchasePriceKopecks !== undefined) row.purchase_price_kopecks = order.purchasePriceKopecks;
  if ("sellingPriceKopecks" in order && order.sellingPriceKopecks !== undefined) row.selling_price_kopecks = order.sellingPriceKopecks;
  if ("commissionKopecks" in order && order.commissionKopecks !== undefined) row.commission_kopecks = order.commissionKopecks;
  if ("status" in order && order.status !== undefined) row.status = order.status;
  if ("notes" in order && order.notes !== undefined) row.notes = order.notes;
  return row;
}

/** Supabase persistence. Postgres RLS is the security boundary; owner filters are also applied explicitly. */
export class SupabaseOrderRepository implements OrderRepository {
  constructor(private readonly client: SupabaseClient) {}

  async list(ownerId: string): Promise<Order[]> {
    const { data, error } = await this.client.from("orders").select("*")
      .eq("owner_id", ownerId).order("order_date", { ascending: false });
    if (error) throw new Error(error.message);
    return (data as OrderRow[]).map(mapOrderRow);
  }

  async get(ownerId: string, orderId: string): Promise<Order | null> {
    const { data, error } = await this.client.from("orders").select("*")
      .eq("owner_id", ownerId).eq("id", orderId).maybeSingle();
    if (error) throw new Error(error.message);
    return data ? mapOrderRow(data as OrderRow) : null;
  }

  async create(order: NewOrder): Promise<Order> {
    const { data, error } = await this.client.from("orders").insert(toDatabase(order))
      .select("*").single();
    if (error) throw new Error(error.message);
    return mapOrderRow(data as OrderRow);
  }

  async update(ownerId: string, orderId: string, changes: OrderChanges): Promise<Order> {
    const { data, error } = await this.client.from("orders").update(toDatabase(changes))
      .eq("owner_id", ownerId).eq("id", orderId).select("*").single();
    if (error) throw new Error(error.message);
    return mapOrderRow(data as OrderRow);
  }

  async delete(ownerId: string, orderId: string): Promise<void> {
    const { error, count } = await this.client.from("orders").delete({ count: "exact" })
      .eq("owner_id", ownerId).eq("id", orderId);
    if (error) throw new Error(error.message);
    if (count === 0) throw new Error("Order not found.");
  }
}

export function createSupabaseOrderRepository(client: SupabaseClient): SupabaseOrderRepository {
  return new SupabaseOrderRepository(client);
}
