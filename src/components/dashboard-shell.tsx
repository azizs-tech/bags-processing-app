"use client";

import { useEffect, useState } from "react";

type Theme = "light" | "dark";

const navigation = [
  { label: "Overview", icon: "◫", active: true },
  { label: "Orders", icon: "▤", active: false },
  { label: "Returns", icon: "↶", active: false },
  { label: "Analytics", icon: "▥", active: false },
];

const metrics = [
  { label: "Total orders", value: "0", note: "All recorded orders", icon: "▤" },
  { label: "Completed", value: "0", note: "Successfully delivered", icon: "✓" },
  { label: "In transit", value: "0", note: "Currently on the way", icon: "↗" },
  { label: "Returned", value: "0", note: "Returned by customers", icon: "↶" },
];

export function DashboardShell() {
  const [theme, setTheme] = useState<Theme>("light");

  useEffect(() => {
    const savedTheme = window.localStorage.getItem("bagflow-theme");
    if (savedTheme === "light" || savedTheme === "dark") {
      setTheme(savedTheme);
    }
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem("bagflow-theme", theme);
  }, [theme]);

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#" aria-label="BagFlow home">
          <span className="brand-mark">B</span><span>bagflow</span>
        </a>
        <div className="workspace-label">WORKSPACE</div>
        <nav className="main-nav" aria-label="Main navigation">
          {navigation.map((item) => (
            <a className={item.active ? "nav-link active" : "nav-link"}
              href={item.active ? "#overview" : "#coming-soon"} key={item.label}
              aria-current={item.active ? "page" : undefined}
              title={item.active ? undefined : "Available in a later task"}>
              <span className="nav-icon" aria-hidden="true">{item.icon}</span>
              <span>{item.label}</span>
              {!item.active && <span className="nav-soon">Soon</span>}
            </a>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-help">
            <div className="help-icon">?</div>
            <div><strong>Need a hand?</strong><span>Your workspace, made simple.</span></div>
          </div>
          <div className="profile-mini">
            <div className="avatar">A</div>
            <div className="profile-copy"><strong>Personal workspace</strong><span>Owner account</span></div>
            <span className="more-icon" aria-hidden="true">···</span>
          </div>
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
            <div className="avatar top-avatar" aria-label="Profile">A</div>
          </div>
        </header>

        <div className="content">
          <section className="welcome-row">
            <div>
              <div className="eyebrow">YOUR BUSINESS AT A GLANCE</div>
              <h1>Good to see you<span className="wave">✦</span></h1>
              <p className="page-subtitle">Here’s what’s happening with your bag orders.</p>
            </div>
            <button className="primary-button" type="button" disabled title="Order creation is coming in the next task">
              <span aria-hidden="true">＋</span> Add new order <span className="button-soon">Soon</span>
            </button>
          </section>

          <section className="metric-grid" aria-label="Order summary">
            {metrics.map((metric, index) => (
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
              <div className="finance-heading"><div><div className="finance-label">CAPITAL IN TRANSIT</div><div className="finance-value">₽0.00</div></div><span className="finance-icon blue">↗</span></div>
              <p>Purchase cost of orders currently on the way</p>
              <div className="finance-foot"><span className="status-dot blue-dot" /> Updates as orders are added</div>
            </article>
            <article className="finance-card">
              <div className="finance-heading"><div><div className="finance-label">EXPECTED PROFIT IN TRANSIT</div><div className="finance-value">₽0.00</div></div><span className="finance-icon green">↗</span></div>
              <p>Estimated margin from active deliveries</p>
              <div className="finance-foot"><span className="status-dot green-dot" /> Based on order prices</div>
            </article>
          </section>

          <section className="orders-card">
            <div className="orders-heading">
              <div><h2>Recent orders</h2><p>Your latest bag orders will appear here.</p></div>
              <button className="text-button" type="button" disabled>View all <span aria-hidden="true">→</span></button>
            </div>
            <div className="empty-state">
              <div className="empty-illustration" aria-hidden="true"><div className="empty-box">▤</div><span className="spark spark-one">✦</span><span className="spark spark-two">✧</span></div>
              <h3>Your order list is ready</h3>
              <p>Once you add your first order, you’ll see its platform, bag model, delivery status, and profit here.</p>
              <span className="empty-hint">Order management is the next development task.</span>
            </div>
          </section>
          <footer className="page-footer"><span>BagFlow <span className="footer-dot">·</span> Personal order management</span><span>Built for clarity, one order at a time.</span></footer>
        </div>
      </section>
    </main>
  );
}
