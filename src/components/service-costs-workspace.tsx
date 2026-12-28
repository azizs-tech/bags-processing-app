"use client";

import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";

type ServiceCost = {
  id: string;
  platform: string;
  serviceName: string;
  costKopecks: number;
  description: string;
  serviceDate: string;
};

type ServiceCostRow = {
  id: string;
  platform: string;
  service_name: string;
  cost_kopecks: number | string;
  description: string;
  service_date: string;
};

const EMPTY_FORM = { platform: "", serviceName: "", cost: "", description: "", serviceDate: new Date().toISOString().slice(0, 10) };

function parseMoney(value: string): number | null {
  const normalized = value.trim().replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null;
  const [rubles, kopecks = ""] = normalized.split(".");
  const amount = Number(rubles) * 100 + Number(kopecks.padEnd(2, "0"));
  return Number.isSafeInteger(amount) ? amount : null;
}

function formatMoney(kopecks: number): string {
  return new Intl.NumberFormat("en", { style: "currency", currency: "RUB" }).format(kopecks / 100);
}

function mapRow(row: ServiceCostRow): ServiceCost {
  return {
    id: row.id,
    platform: row.platform,
    serviceName: row.service_name,
    costKopecks: Number(row.cost_kopecks),
    description: row.description,
    serviceDate: row.service_date,
  };
}

export function ServiceCostsWorkspace({ ownerId, supabase }: { ownerId: string; supabase: SupabaseClient }) {
  const [items, setItems] = useState<ServiceCost[]>([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editing, setEditing] = useState<ServiceCost | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const refresh = useCallback(async () => {
    const { data, error } = await supabase.from("service_costs").select("*")
      .eq("owner_id", ownerId).order("service_date", { ascending: false }).order("created_at", { ascending: false });
    if (error) {
      setMessage(`Could not load service costs: ${error.message}`);
    } else {
      setItems((data as ServiceCostRow[]).map(mapRow));
    }
    setLoaded(true);
  }, [supabase, ownerId]);

  useEffect(() => { void refresh(); }, [refresh]);

  function openCreate() {
    setEditing(null);
    setForm({ ...EMPTY_FORM, serviceDate: new Date().toISOString().slice(0, 10) });
    setFormOpen(true);
    setMessage("");
  }

  function openEdit(item: ServiceCost) {
    setEditing(item);
    setForm({
      platform: item.platform,
      serviceName: item.serviceName,
      cost: (item.costKopecks / 100).toFixed(2),
      description: item.description,
      serviceDate: item.serviceDate,
    });
    setFormOpen(true);
    setMessage("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const costKopecks = parseMoney(form.cost);
    if (!form.platform.trim() || !form.serviceName.trim() || !form.description.trim() || costKopecks === null) {
      setMessage("Enter a platform, service, valid cost, and description.");
      return;
    }
    if (form.platform.trim().length > 120 || form.serviceName.trim().length > 160 || form.description.trim().length > 2000) {
      setMessage("Please shorten the platform, service name, or description.");
      return;
    }

    setBusy(true);
    const payload = {
      owner_id: ownerId,
      platform: form.platform.trim(),
      service_name: form.serviceName.trim(),
      cost_kopecks: costKopecks,
      description: form.description.trim(),
      service_date: form.serviceDate,
    };
    const result = editing
      ? await supabase.from("service_costs").update(payload).eq("owner_id", ownerId).eq("id", editing.id)
      : await supabase.from("service_costs").insert(payload);
    setBusy(false);

    if (result.error) {
      setMessage(`Could not save service cost: ${result.error.message}`);
      return;
    }
    setFormOpen(false);
    setEditing(null);
    setMessage(editing ? "Service cost updated." : "Service cost added.");
    await refresh();
  }

  async function handleDelete(item: ServiceCost) {
    if (!window.confirm(`Delete "${item.serviceName}"? This cannot be undone.`)) return;
    const { error } = await supabase.from("service_costs").delete().eq("owner_id", ownerId).eq("id", item.id);
    if (error) setMessage(`Could not delete service cost: ${error.message}`);
    else {
      setMessage("Service cost deleted.");
      await refresh();
    }
  }

  const totalKopecks = items.reduce((total, item) => total + item.costKopecks, 0);

  return (
    <section className="orders-workspace" id="service-costs" aria-labelledby="service-costs-title">
      <div className="orders-toolbar">
        <div>
          <h2 id="service-costs-title">Service Costs</h2>
          <p>Track platform fees and paid services, what they do, and how much they cost.</p>
        </div>
        <button className="primary-button active-button" type="button" onClick={openCreate}><span aria-hidden="true">＋</span> Add service cost</button>
      </div>
      <div className="service-cost-summary">
        <span>Total recorded service costs</span>
        <strong>{formatMoney(totalKopecks)}</strong>
        <span>{items.length} {items.length === 1 ? "record" : "records"}</span>
      </div>
      {message && <p className="orders-message" role="status">{message}</p>}
      {!loaded ? <p className="orders-loading">Loading service costs…</p> : items.length === 0 ? (
        <div className="orders-empty">
          <div className="empty-box" aria-hidden="true">₽</div>
          <h3>No service costs yet</h3>
          <p>Add marketplace services, advertising, delivery extras, subscriptions, or other business expenses.</p>
          <button className="primary-button active-button" type="button" onClick={openCreate}>＋ Add your first service cost</button>
        </div>
      ) : (
        <div className="orders-table-wrap">
          <table className="orders-table service-cost-table">
            <thead><tr><th>Date</th><th>Platform</th><th>Service</th><th>Cost</th><th>What it does</th><th><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>{items.map((item) => (
              <tr key={item.id}>
                <td>{item.serviceDate}</td>
                <td>{item.platform}</td>
                <td><strong>{item.serviceName}</strong></td>
                <td>{formatMoney(item.costKopecks)}</td>
                <td className="service-description">{item.description}</td>
                <td><div className="row-actions">
                  <button type="button" onClick={() => openEdit(item)}>Edit</button>
                  <button type="button" className="delete-action" onClick={() => void handleDelete(item)}>Delete</button>
                </div></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
      {formOpen && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setFormOpen(false); }}>
          <section className="order-modal" role="dialog" aria-modal="true" aria-labelledby="service-cost-modal-title">
            <div className="modal-heading">
              <div><h2 id="service-cost-modal-title">{editing ? "Edit service cost" : "Add a service cost"}</h2><p>Record the platform, service, amount, and purpose.</p></div>
              <button type="button" className="modal-close" onClick={() => setFormOpen(false)} aria-label="Close dialog">×</button>
            </div>
            <form onSubmit={(event) => void handleSubmit(event)}>
              <div className="form-grid">
                <label>Platform<input required maxLength={120} value={form.platform} onChange={(event) => setForm({ ...form, platform: event.target.value })} placeholder="e.g. Avito, Ozon, Wildberries" /></label>
                <label>Service name<input required maxLength={160} value={form.serviceName} onChange={(event) => setForm({ ...form, serviceName: event.target.value })} placeholder="e.g. Promotion package" /></label>
                <label>Cost (RUB)<input required inputMode="decimal" value={form.cost} onChange={(event) => setForm({ ...form, cost: event.target.value })} placeholder="0.00" /></label>
                <label>Date<input required type="date" value={form.serviceDate} onChange={(event) => setForm({ ...form, serviceDate: event.target.value })} /></label>
                <label className="form-wide">What does this service do?<textarea required rows={4} maxLength={2000} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="Describe what the service provides or why you pay for it…" /></label>
              </div>
              <div className="modal-actions">
                <button type="button" className="secondary-button" onClick={() => setFormOpen(false)}>Cancel</button>
                <button type="submit" className="primary-button active-button" disabled={busy}>{busy ? "Saving…" : editing ? "Save changes" : "Add service cost"}</button>
              </div>
            </form>
          </section>
        </div>
      )}
    </section>
  );
}
