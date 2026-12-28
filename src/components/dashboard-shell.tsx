"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { OrdersWorkspace } from "./orders-workspace";
import { ServiceCostsWorkspace } from "./service-costs-workspace";
import type { Order } from "@/lib/orders";
import { calculateDashboardSummary, calculateOrderSummary } from "@/lib/finance";
import type { SupabaseClient } from "@supabase/supabase-js";

type Theme = "light" | "dark";

const navigation = [
  { label: "Overview", icon: "◫", href: "#overview" },
  { label: "Orders", icon: "▤", href: "#orders" },
  { label: "Completed", icon: "✓", href: "#completed" },
  { label: "Returns", icon: "↶", href: "#returns" },
  { label: "Analytics", icon: "▥", href: "#analytics" },
  { label: "Service Costs", icon: "₽", href: "#service-costs" },
];

function formatRubles(kopecks: number): string {
  return new Intl.NumberFormat("en", { style: "currency", currency: "RUB" }).format(kopecks / 100);
}

export function DashboardShell({ userId, userEmail, supabase, onSignOut }: { userId: string; userEmail: string; supabase: SupabaseClient; onSignOut: () => void }) {
  const [theme, setTheme] = useState<Theme>("light");
  const [orders, setOrders] = useState<Order[]>([]);
  const [profileName, setProfileName] = useState(userEmail || "Owner");
  const [workspaceName, setWorkspaceName] = useState("Personal workspace");
  const [profileNameDraft, setProfileNameDraft] = useState(userEmail || "Owner");
  const [workspaceNameDraft, setWorkspaceNameDraft] = useState("Personal workspace");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const summary = calculateDashboardSummary(orders);

  useEffect(() => {
    const savedTheme = window.localStorage.getItem("bagflow-theme");
    if (savedTheme === "light" || savedTheme === "dark") setTheme(savedTheme);

    const savedProfileName = window.localStorage.getItem("bagflow-profile-name");
    const savedWorkspaceName = window.localStorage.getItem("bagflow-workspace-name");
    if (savedProfileName?.trim()) {
      setProfileName(savedProfileName);
      setProfileNameDraft(savedProfileName);
    } else if (userEmail) {
      setProfileName(userEmail);
      setProfileNameDraft(userEmail);
    }
    if (savedWorkspaceName?.trim()) {
      setWorkspaceName(savedWorkspaceName);
      setWorkspaceNameDraft(savedWorkspaceName);
    }
  }, [userEmail]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem("bagflow-theme", theme);
  }, [theme]);

  function openSettings() {
    setProfileNameDraft(profileName);
    setWorkspaceNameDraft(workspaceName);
    setSettingsOpen(true);
  }

  function saveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextProfileName = profileNameDraft.trim();
    const nextWorkspaceName = workspaceNameDraft.trim();
    if (!nextProfileName || !nextWorkspaceName) return;

    setProfileName(nextProfileName);
    setWorkspaceName(nextWorkspaceName);
    window.localStorage.setItem("bagflow-profile-name", nextProfileName);
    window.localStorage.setItem("bagflow-workspace-name", nextWorkspaceName);
    setSettingsOpen(false);
  }

  const avatarLetter = profileName.trim().charAt(0).toUpperCase() || "O";

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#" aria-label="AureaBagsFlow home">
          <span className="brand-mark">B</span><span>AureaBagsFlow</span>
        </a>
        <div className="workspace-label">WORKSPACE</div>
        <nav className="main-nav" aria-label="Main navigation">
          {navigation.map((item) => (
            <a className="nav-link" href={item.href} key={item.label}>
              <span className="nav-icon" aria-hidden="true">{item.icon}</span>
              <span>{item.label}</span>
            </a>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-help">
            <div className="help-icon">?</div>
            <div><strong>Need a hand?</strong><span>Your workspace, made simple.</span></div>
          </div>
          <button className="profile-mini profile-settings-trigger" type="button" onClick={openSettings} aria-label="Open profile and preferences">
            <span className="avatar">{avatarLetter}</span>
            <span className="profile-copy"><strong>{workspaceName}</strong><span>{profileName}</span></span>
            <span className="more-icon" aria-hidden="true">···</span>
          </button>
        </div>
      </aside>

      <section className="main-panel" id="overview">
        <header className="topbar">
          <div className="breadcrumbs"><span>Workspace</span><span className="crumb-separator">/</span><strong>Overview</strong></div>
          <div className="topbar-actions">
            <span className="currency-pill"><span className="currency-dot" /> RUB · Russian ruble</span>
            <button className="theme-button" type="button"
              onClick={() => setTheme((current) => current === "light" ? "dark" : "light")}
              aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`}>
              <span aria-hidden="true">{theme === "light" ? "☾" : "☀"}</span>
            </button>
            <button className="avatar top-avatar profile-avatar-button" type="button" onClick={openSettings} aria-label="Open profile settings">{avatarLetter}</button>
            <button className="sign-out-button" type="button" onClick={onSignOut}>Sign out</button>
          </div>
        </header>

        <div className="content">
          <section className="welcome-row">
            <div>
              <div className="eyebrow">YOUR BUSINESS AT A GLANCE</div>
              <h1>Good to see you<span className="wave">✦</span></h1>
              <p className="page-subtitle">Here’s what’s happening with your bag orders.</p>
            </div>
            <a className="primary-button active-button dashboard-add-button" href="#orders"><span aria-hidden="true">＋</span> Add new order</a>
          </section>

          <section className="metric-grid" aria-label="Order summary">
            {[
              { label: "Total orders", value: summary.totalOrders, note: "All recorded orders", icon: "▤" },
              { label: "Completed", value: summary.completedOrders, note: "Delivered, excluding full returns", icon: "✓" },
              { label: "In transit", value: summary.inTransitOrders, note: "On the way or waiting at pickup point", icon: "↗" },
              { label: "Returned", value: summary.returnedOrders, note: "Orders with partial or full returns", icon: "↶" },
            ].map((metric, index) => (
              <article className="metric-card" key={metric.label}>
                <div className="metric-top">
                  <span className={`metric-icon metric-icon-${index}`} aria-hidden="true">{metric.icon}</span>
                  <span className="metric-menu" aria-hidden="true">···</span>
                </div>
                <div className="metric-label">{metric.label}</div>
                <div className="metric-value">{metric.value}</div>
                <div className="metric-note">{metric.note}</div>
              </article>
            ))}
          </section>

          <section className="finance-grid" aria-label="Financial overview">
            <article className="finance-card">
              <div className="finance-heading"><div><div className="finance-label">CAPITAL IN TRANSIT</div><div className="finance-value">{formatRubles(summary.capitalInTransitKopecks)}</div></div><span className="finance-icon blue">↗</span></div>
              <p>Purchase cost of orders currently on the way</p>
              <div className="finance-foot"><span className="status-dot blue-dot" /> Updates as orders are added</div>
            </article>
            <article className="finance-card">
              <div className="finance-heading"><div><div className="finance-label">EXPECTED PROFIT IN TRANSIT</div><div className="finance-value">{formatRubles(summary.expectedProfitInTransitKopecks)}</div></div><span className="finance-icon green">↗</span></div>
              <p>Estimated margin from active deliveries</p>
              <div className="finance-foot"><span className="status-dot green-dot" /> Based on order prices</div>
            </article>
          </section>

          <section className="finance-grid" aria-label="Realized financial overview">
            <article className="finance-card realized-card">
              <div className="finance-heading"><div><div className="finance-label">REALIZED PROFIT</div><div className="finance-value">{formatRubles(summary.realizedProfitKopecks)}</div></div><span className="finance-icon green">✓</span></div>
              <p>Profit from completed orders after subtracting returned units</p>
              <div className="finance-foot"><span className="status-dot green-dot" /> Net of partial and full returns</div>
            </article>
            <article className="finance-card pending-card">
              <div className="finance-heading"><div><div className="finance-label">PENDING ORDERS</div><div className="finance-value">{summary.pendingOrders}</div></div><span className="finance-icon blue">◷</span></div>
              <p>Orders awaiting dispatch</p>
              <div className="finance-foot"><span className="status-dot blue-dot" /> Not included in transit capital</div>
            </article>
          </section>

          <OrdersWorkspace ownerId={userId} supabase={supabase} onOrdersChange={setOrders} />
          <section className="orders-workspace" id="completed" aria-labelledby="completed-title">
            <div className="orders-toolbar">
              <div>
                <h2 id="completed-title">Completed Orders</h2>
                <p>Review delivered orders and the profit earned from each one, after commission and returns.</p>
              </div>
            </div>
            {(() => {
              const completedOrders = orders.filter((order) => order.status === "completed" || order.status === "returned");
              const totalProfitKopecks = completedOrders.reduce(
                (total, order) => total + calculateOrderSummary(order).expectedProfitKopecks,
                0,
              );
              return (
                <>
                  <div className="completed-summary">
                    <div><span>Completed orders</span><strong>{completedOrders.length}</strong></div>
                    <div><span>Total realized profit</span><strong>{formatRubles(totalProfitKopecks)}</strong></div>
                  </div>
                  {completedOrders.length === 0 ? (
                    <div className="orders-empty">
                      <h3>No completed orders yet</h3>
                      <p>When you mark an order as completed, it will appear here with its realized profit.</p>
                    </div>
                  ) : (
                    <div className="orders-table-wrap">
                      <table className="orders-table completed-orders-table">
                        <thead><tr><th>Bag model</th><th>Platform</th><th>Order date</th><th>Qty sold</th><th>Revenue after commission</th><th>Purchase cost</th><th>Realized profit</th><th>Status</th></tr></thead>
                        <tbody>{completedOrders.map((order) => {
                          const result = calculateOrderSummary(order);
                          const netRevenue = result.expectedRevenueKopecks - result.commissionCostKopecks;
                          return (
                            <tr key={order.id}>
                              <td><strong>{order.bagModel}</strong><span className="table-sub">{order.id.slice(0, 8)}</span></td>
                              <td>{order.platform}</td>
                              <td>{order.orderDate}</td>
                              <td>{result.retainedQuantity} / {order.quantity}</td>
                              <td>{formatRubles(netRevenue)}</td>
                              <td>{formatRubles(result.purchaseCostKopecks)}</td>
                              <td className={result.expectedProfitKopecks >= 0 ? "profit-positive" : "profit-negative"}>{formatRubles(result.expectedProfitKopecks)}</td>
                              <td><span className={`order-status status-${order.status}`}>{order.status}</span></td>
                            </tr>
                          );
                        })}</tbody>
                      </table>
                    </div>
                  )}
                </>
              );
            })()}
          </section>
          <section className="orders-workspace" id="returns" aria-labelledby="returns-title">
            <div className="orders-toolbar">
              <div>
                <h2 id="returns-title">Returns</h2>
                <p>Orders with returned units, including partial and full returns.</p>
              </div>
            </div>
            {orders.filter((order) => order.returnedQuantity > 0).length === 0 ? (
              <div className="orders-empty">
                <h3>No returns recorded</h3>
                <p>When you record a return on an order, it will appear here.</p>
              </div>
            ) : (
              <div className="orders-table-wrap">
                <table className="orders-table">
                  <thead><tr><th>Bag model</th><th>Platform</th><th>Order date</th><th>Returned</th><th>Original quantity</th><th>Status</th></tr></thead>
                  <tbody>
                    {orders.filter((order) => order.returnedQuantity > 0).map((order) => (
                      <tr key={order.id}>
                        <td><strong>{order.bagModel}</strong></td>
                        <td>{order.platform}</td>
                        <td>{order.orderDate}</td>
                        <td>{order.returnedQuantity}</td>
                        <td>{order.quantity}</td>
                        <td><span className={`order-status status-${order.status}`}>{order.status === "at_pickup_point" ? "At pickup point" : order.status.replace("_", " ")}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
          <section className="orders-workspace" id="analytics" aria-labelledby="analytics-title">
            <div className="orders-toolbar">
              <div>
                <h2 id="analytics-title">Analytics</h2>
                <p>A live summary calculated from your saved orders.</p>
              </div>
            </div>
            <div className="metric-grid" aria-label="Order analytics">
              <article className="metric-card"><div className="metric-label">Total orders</div><div className="metric-value">{summary.totalOrders}</div><div className="metric-note">All recorded orders</div></article>
              <article className="metric-card"><div className="metric-label">Pending</div><div className="metric-value">{summary.pendingOrders}</div><div className="metric-note">Awaiting dispatch</div></article>
              <article className="metric-card"><div className="metric-label">In transit</div><div className="metric-value">{summary.inTransitOrders}</div><div className="metric-note">On the way or waiting at pickup point</div></article>
              <article className="metric-card"><div className="metric-label">Returns</div><div className="metric-value">{summary.returnedOrders}</div><div className="metric-note">Orders with returned units</div></article>
            </div>
            <div className="finance-grid">
              <article className="finance-card"><div className="finance-label">Capital in transit</div><div className="finance-value">{formatRubles(summary.capitalInTransitKopecks)}</div><p>Purchase cost of active deliveries</p></article>
              <article className="finance-card"><div className="finance-label">Expected profit in transit</div><div className="finance-value">{formatRubles(summary.expectedProfitInTransitKopecks)}</div><p>Estimated margin from active deliveries</p></article>
              <article className="finance-card"><div className="finance-label">Realized profit</div><div className="finance-value">{formatRubles(summary.realizedProfitKopecks)}</div><p>Profit from completed orders after returns</p></article>
            </div>
          </section>
          <ServiceCostsWorkspace ownerId={userId} supabase={supabase} />
          <footer className="page-footer"><span>AureaBagsFlow <span className="footer-dot">·</span> Personal order management</span><span>Built for clarity, one order at a time.</span></footer>
        </div>
      </section>

      {settingsOpen && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setSettingsOpen(false);
        }}>
          <section className="order-modal settings-modal" role="dialog" aria-modal="true" aria-labelledby="settings-title">
            <div className="modal-heading">
              <div><h2 id="settings-title">Profile & preferences</h2><p>Personalize your AureaBagsFlow workspace on this browser.</p></div>
              <button type="button" className="modal-close" onClick={() => setSettingsOpen(false)} aria-label="Close settings">×</button>
            </div>
            <form onSubmit={saveSettings}>
              <div className="form-grid">
                <label className="form-wide">Your display name
                  <input required maxLength={60} value={profileNameDraft} onChange={(event) => setProfileNameDraft(event.target.value)} placeholder="Enter your name" />
                </label>
                <label className="form-wide">Workspace name
                  <input required maxLength={80} value={workspaceNameDraft} onChange={(event) => setWorkspaceNameDraft(event.target.value)} placeholder="Enter a workspace name" />
                </label>
                <label>Language
                  <input value="English" disabled readOnly />
                </label>
                <label>Currency
                  <input value="RUB · Russian ruble" disabled readOnly />
                </label>
                <div className="settings-preference form-wide">
                  <span className="settings-preference-label">Appearance</span>
                  <div className="settings-theme-options">
                    <button type="button" className={theme === "light" ? "settings-theme-option selected" : "settings-theme-option"} onClick={() => setTheme("light")} aria-pressed={theme === "light"}>☀ Light</button>
                    <button type="button" className={theme === "dark" ? "settings-theme-option selected" : "settings-theme-option"} onClick={() => setTheme("dark")} aria-pressed={theme === "dark"}>☾ Dark</button>
                  </div>
                </div>
              </div>
              <p className="form-note">Profile details and appearance are saved locally in this browser. Language and currency are currently fixed to your selected defaults: English and RUB.</p>
              <div className="modal-actions"><button type="button" className="secondary-button" onClick={() => setSettingsOpen(false)}>Cancel</button><button type="submit" className="primary-button active-button">Save preferences</button></div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}
