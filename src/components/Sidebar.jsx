import React from "react";
import {
  LayoutDashboard,
  BotMessageSquare,
  ArrowLeftRight,
  Scale,
  Network,
  Home,
  ShieldAlert,
} from "lucide-react";

export function Sidebar({ activeView, onNavigate, onRunDailyReport }) {
  const menuItems = [
    { id: "overview", label: "Overview", icon: Home },
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "workspace", label: "Agent Workspace", icon: BotMessageSquare },
  ];

  const financialItems = [
    { id: "transactions", label: "Transactions", icon: ArrowLeftRight },
    { id: "reconciliation", label: "Reconciliation", icon: Scale },
  ];

  const openWebItems = [
    { id: "network", label: "Agent Network", icon: Network },
  ];

  const renderNavGroup = (items) =>
    items.map((item) => {
      const Icon = item.icon;
      return (
        <button
          key={item.id}
          type="button"
          id={`nav-${item.id}`}
          className={`sidebar-item ${activeView === item.id ? "active" : ""}`}
          onClick={() => onNavigate(item.id)}
        >
          <Icon size={17} strokeWidth={2} />
          <span>{item.label}</span>
        </button>
      );
    });

  return (
    <aside className="sidebar" aria-label="Application navigation">
      <button type="button" className="sidebar-brand" onClick={() => onNavigate("overview")}>
        <div className="sidebar-logo" aria-hidden="true">A</div>
        <div>
          <span className="sidebar-title">MoneySupervisor</span>
          <span className="sidebar-sub">Kampala Agency · UGX</span>
        </div>
      </button>

      <div>
        <div className="sidebar-group-label">Menu</div>
        <nav className="sidebar-nav">{renderNavGroup(menuItems)}</nav>
      </div>

      <div>
        <div className="sidebar-group-label">Financial</div>
        <nav className="sidebar-nav">{renderNavGroup(financialItems)}</nav>
      </div>

      <div>
        <div className="sidebar-group-label">Open Agentic Web</div>
        <nav className="sidebar-nav">{renderNavGroup(openWebItems)}</nav>
      </div>

      <div className="sidebar-status-card">
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <ShieldAlert size={16} color="#fbbf24" />
          <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.04em", color: "#fde68a" }}>
            SHIFT AUDIT STATUS
          </span>
        </div>
        <h4>Discrepancy Detected</h4>
        <p>
          2 unmatched items, 1 duplicate suspect, and 2 reversals await verification.
        </p>
        <button
          type="button"
          className="sidebar-status-btn"
          onClick={onRunDailyReport}
        >
          Run Daily Report
        </button>
      </div>
    </aside>
  );
}
