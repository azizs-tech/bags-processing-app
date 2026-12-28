"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import type { NewOrder, Order, OrderStatus } from "@/lib/orders";
import {
  getAvailableStatusTransitions,
  recordOrderReturn,
  transitionOrderStatus,
  validateNewOrder,
} from "@/lib/orders";
import { createSupabaseOrderRepository } from "@/lib/supabase-order-repository";
import type { SupabaseClient } from "@supabase/supabase-js";

const EMPTY_FORM = {
  platform: "",
  deliveryCompany: "",
  bagModel: "",
  orderDate: "",
  quantity: "1",
  purchasePrice: "",
  sellingPrice: "",
  commission: "0",
  status: "pending" as OrderStatus,
  notes: "",
};

function moneyToKopecks(value: string): number | null {
  const normalized = value.trim().replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null;
  const [rubles, kopecks = ""] = normalized.split(".");
  const result = Number(rubles) * 100 + Number(kopecks.padEnd(2, "0"));
  return Number.isSafeInteger(result) ? result : null;
}

function formatStatus(status: OrderStatus): string {
  if (status === "at_pickup_point") return "At pickup point";
  return status.replace("_", " ").replace(/^\w/, (letter) => letter.toUpperCase());
}

function formatMoney(kopecks: number): string {
  return new Intl.NumberFormat("en", {
    style: "currency",
    currency: "RUB",
    minimumFractionDigits: 2,
  }).format(kopecks / 100);
}

function toForm(order: Order) {
  return {
    platform: order.platform,
    deliveryCompany: order.deliveryCompany,
    bagModel: order.bagModel,
    orderDate: order.orderDate,
    quantity: String(order.quantity),
    purchasePrice: (order.purchasePriceKopecks / 100).toFixed(2),
    sellingPrice: (order.sellingPriceKopecks / 100).toFixed(2),
    commission: (order.commissionKopecks / 100).toFixed(2),
    status: order.status,
    notes: order.notes,
  };
}

export function OrdersWorkspace({ ownerId, supabase, onOrdersChange }: { ownerId: string; supabase: SupabaseClient; onOrdersChange?: (orders: Order[]) => void }) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [editing, setEditing] = useState<Order | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formOpen, setFormOpen] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const [returning, setReturning] = useState<Order | null>(null);
  const [returnQuantity, setReturnQuantity] = useState("1");
  const [returnErrors, setReturnErrors] = useState<string[]>([]);

  const repository = useMemo(() => {
    if (typeof window === "undefined") return null;
    return createSupabaseOrderRepository(supabase);
  }, [supabase]);

  const refresh = useCallback(async () => {
    if (!repository) return;
    try {
      const nextOrders = await repository.list(ownerId);
      setOrders(nextOrders);
      onOrdersChange?.(nextOrders);
    } catch (error) {
      setMessage(error instanceof Error ? `Could not load orders: ${error.message}` : "Could not load orders.");
    } finally {
      setLoaded(true);
    }
  }, [repository, ownerId, onOrdersChange]);

  useEffect(() => { void refresh(); }, [refresh]);

  function openCreate() {
    setEditing(null);
    setForm({ ...EMPTY_FORM, orderDate: new Date().toISOString().slice(0, 10) });
    setErrors([]);
    setMessage("");
    setFormOpen(true);
  }

  function openEdit(order: Order) {
    setEditing(order);
    setForm(toForm(order));
    setErrors([]);
    setMessage("");
    setFormOpen(true);
  }

  function closeForm() {
    setFormOpen(false);
    setEditing(null);
    setErrors([]);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!repository) return;

    const purchasePriceKopecks = moneyToKopecks(form.purchasePrice);
    const sellingPriceKopecks = moneyToKopecks(form.sellingPrice);
    const commissionKopecks = form.commission.trim() === "" ? 0 : moneyToKopecks(form.commission);
    const newOrder: NewOrder = {
      ownerId,
      platform: form.platform.trim(),
      deliveryCompany: form.deliveryCompany.trim(),
      bagModel: form.bagModel.trim(),
      orderDate: form.orderDate,
      quantity: Number(form.quantity),
      returnedQuantity: editing?.returnedQuantity ?? 0,
      purchasePriceKopecks: purchasePriceKopecks ?? -1,
      sellingPriceKopecks: sellingPriceKopecks ?? -1,
      commissionKopecks: commissionKopecks ?? -1,
      status: editing ? editing.status : form.status,
      notes: form.notes.trim(),
    };

    const validationErrors = validateNewOrder(newOrder);
    if (purchasePriceKopecks === null) validationErrors.push("Enter a valid purchase price (for example, 1250.00).");
    if (sellingPriceKopecks === null) validationErrors.push("Enter a valid selling price (for example, 1800.00).");
    if (commissionKopecks === null) validationErrors.push("Enter a valid commission (for example, 490.00).");
    if (validationErrors.length) {
      setErrors(validationErrors);
      return;
    }

    try {
      if (editing) await repository.update(ownerId, editing.id, newOrder);
      else await repository.create(newOrder);
      await refresh();
      closeForm();
      setMessage(editing ? "Order updated." : "Order added.");
    } catch {
      setErrors(["Could not save this order. Please try again."]);
    }
  }

  async function handleStatusChange(order: Order, nextStatus: OrderStatus) {
    if (!repository) return;
    try {
      const updated = transitionOrderStatus(order, nextStatus);
      await repository.update(ownerId, order.id, { status: updated.status });
      await refresh();
      setMessage(`Order status changed to ${formatStatus(updated.status)}.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not update order status.");
    }
  }

  function openReturn(order: Order) {
    setReturning(order);
    setReturnQuantity("1");
    setReturnErrors([]);
  }

  async function handleReturn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!repository || !returning) return;
    const quantity = Number(returnQuantity);
    try {
      const updated = recordOrderReturn(returning, quantity);
      await repository.update(ownerId, returning.id, {
        returnedQuantity: updated.returnedQuantity,
        status: updated.status,
      });
      await refresh();
      setReturning(null);
      setMessage(`${quantity} unit(s) recorded as returned.`);
    } catch (error) {
      setReturnErrors([error instanceof Error ? error.message : "Could not record this return."]);
    }
  }

  async function handleDelete(order: Order) {
    if (!repository || !window.confirm(`Delete the order for "${order.bagModel}"? This cannot be undone.`)) return;
    try {
      await repository.delete(ownerId, order.id);
      await refresh();
      setMessage("Order deleted.");
    } catch {
      setMessage("Could not delete this order. Please try again.");
    }
  }

  return (
    <section className="orders-workspace" id="orders">
      <div className="orders-toolbar">
        <div>
          <h2>All orders</h2>
          <p>Manage your bag orders. Your orders are securely synced to your BagFlow account.</p>
        </div>
        <button className="primary-button active-button" type="button" onClick={openCreate}>
          <span aria-hidden="true">＋</span> Add order
        </button>
      </div>

      {message && <p className="orders-message" role="status">{message}</p>}

      {!loaded ? <p className="orders-loading">Loading your orders…</p> :
        orders.length === 0 ? (
          <div className="orders-empty">
            <div className="empty-box" aria-hidden="true">▤</div>
            <h3>No orders yet</h3>
            <p>Add your first order to start tracking bag models, delivery, and costs.</p>
            <button className="primary-button active-button" type="button" onClick={openCreate}>＋ Add your first order</button>
          </div>
        ) : (
          <div className="orders-table-wrap">
            <table className="orders-table">
              <thead><tr>
                <th>Order / bag model</th><th>Platform</th><th>Delivery</th>
                <th>Date</th><th>Qty</th><th>Purchase</th><th>Selling</th><th>Commission / bag</th>
                <th>Status</th><th>Returned</th><th><span className="sr-only">Actions</span></th>
              </tr></thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order.id}>
                    <td><strong>{order.bagModel}</strong><span className="table-sub">{order.id.slice(0, 8)}</span></td>
                    <td>{order.platform}</td><td>{order.deliveryCompany}</td>
                    <td>{order.orderDate}</td><td>{order.quantity}</td>
                    <td>{formatMoney(order.purchasePriceKopecks)}</td>
                    <td>{formatMoney(order.sellingPriceKopecks)}</td>
                    <td>{formatMoney(order.commissionKopecks)}</td>
                    <td>
                      <span className={`order-status status-${order.status}`}>{formatStatus(order.status)}</span>
                      {getAvailableStatusTransitions(order.status).length > 0 && (
                        <select className="status-transition" aria-label={`Change status for ${order.bagModel}`}
                          value="" onChange={(event) => {
                            if (event.target.value) void handleStatusChange(order, event.target.value as OrderStatus);
                          }}>
                          <option value="">Change…</option>
                          {getAvailableStatusTransitions(order.status).map((status) => (
                            <option key={status} value={status}>{formatStatus(status)}</option>
                          ))}
                        </select>
                      )}
                    </td>
                    <td>{order.returnedQuantity} / {order.quantity}</td>
                    <td><div className="row-actions">
                      {order.status === "completed" && order.returnedQuantity < order.quantity && (
                        <button type="button" onClick={() => openReturn(order)} aria-label={`Record return for ${order.bagModel}`}>Return</button>
                      )}
                      <button type="button" onClick={() => openEdit(order)} aria-label={`Edit ${order.bagModel}`}>Edit</button>
                      <button type="button" className="delete-action" onClick={() => void handleDelete(order)} aria-label={`Delete ${order.bagModel}`}>Delete</button>
                    </div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

      {returning && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setReturning(null);
        }}>
          <section className="order-modal return-modal" role="dialog" aria-modal="true" aria-labelledby="return-modal-title">
            <div className="modal-heading">
              <div><h2 id="return-modal-title">Record a return</h2><p>{returning.bagModel} · {returning.quantity - returning.returnedQuantity} unit(s) remaining</p></div>
              <button type="button" className="modal-close" onClick={() => setReturning(null)} aria-label="Close dialog">×</button>
            </div>
            <form onSubmit={(event) => void handleReturn(event)}>
              <div className="form-grid">
                <label className="form-wide">Units returned
                  <input required type="number" min="1" max={returning.quantity - returning.returnedQuantity}
                    step="1" value={returnQuantity} onChange={(event) => setReturnQuantity(event.target.value)} />
                </label>
              </div>
              <p className="form-note">The original order quantity stays {returning.quantity}. When all units have been returned, the order status changes automatically to Returned.</p>
              {returnErrors.length > 0 && <ul className="form-errors" role="alert">{returnErrors.map((error) => <li key={error}>{error}</li>)}</ul>}
              <div className="modal-actions"><button type="button" className="secondary-button" onClick={() => setReturning(null)}>Cancel</button><button type="submit" className="primary-button active-button">Save return</button></div>
            </form>
          </section>
        </div>
      )}

      {formOpen && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) closeForm();
        }}>
          <section className="order-modal" role="dialog" aria-modal="true" aria-labelledby="order-modal-title">
            <div className="modal-heading">
              <div><h2 id="order-modal-title">{editing ? "Edit order" : "Add a new order"}</h2><p>Enter the order details below. Commission is optional; leave it at 0 when there is no fee.</p></div>
              <button type="button" className="modal-close" onClick={closeForm} aria-label="Close dialog">×</button>
            </div>
            <form onSubmit={(event) => void handleSubmit(event)}>
              <div className="form-grid">
                <label>Sales platform<input required maxLength={120} value={form.platform} onChange={(e) => setForm({...form, platform:e.target.value})} placeholder="e.g. Avito" /></label>
                <label>Delivery company<input required maxLength={120} value={form.deliveryCompany} onChange={(e) => setForm({...form, deliveryCompany:e.target.value})} placeholder="e.g. CDEK" /></label>
                <label className="form-wide">Bag model<input required maxLength={160} value={form.bagModel} onChange={(e) => setForm({...form, bagModel:e.target.value})} placeholder="Enter bag model" /></label>
                <label>Order date<input required type="date" value={form.orderDate} onChange={(e) => setForm({...form, orderDate:e.target.value})} /></label>
                <label>Quantity<input required type="number" min="1" step="1" value={form.quantity} onChange={(e) => setForm({...form, quantity:e.target.value})} /></label>
                <label>Purchase price (RUB)<input required inputMode="decimal" value={form.purchasePrice} onChange={(e) => setForm({...form, purchasePrice:e.target.value})} placeholder="0.00" /></label>
                <label>Selling price (RUB)<input required inputMode="decimal" value={form.sellingPrice} onChange={(e) => setForm({...form, sellingPrice:e.target.value})} placeholder="0.00" /></label>
                <label>Commission per bag (RUB)<input inputMode="decimal" value={form.commission} onChange={(e) => setForm({...form, commission:e.target.value})} placeholder="0.00" /></label>
                <label>Status
                  {editing ? (
                    <input value={formatStatus(editing.status)} disabled />
                  ) : (
                    <select required value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as OrderStatus })}>
                      {(["pending", "in_transit", "at_pickup_point", "completed"] as const).map((status) => (
                        <option key={status} value={status}>{formatStatus(status)}</option>
                      ))}
                    </select>
                  )}
                </label>
                <label className="form-wide">Notes (optional)<textarea rows={3} maxLength={2000} value={form.notes} onChange={(e) => setForm({...form, notes:e.target.value})} placeholder="Additional details…" /></label>
              </div>
              {editing ? <p className="form-note">Use the status control in the order list to move this order forward. Record returns with the Return action; the original quantity cannot be edited below the number already returned.</p> : <p className="form-note">Choose the current status for this order. You can continue changing it from the order list according to the order workflow.</p>}
              {errors.length > 0 && <ul className="form-errors" role="alert">{errors.map((error) => <li key={error}>{error}</li>)}</ul>}
              <div className="modal-actions"><button type="button" className="secondary-button" onClick={closeForm}>Cancel</button><button type="submit" className="primary-button active-button">{editing ? "Save changes" : "Create order"}</button></div>
            </form>
          </section>
        </div>
      )}
    </section>
  );
}
