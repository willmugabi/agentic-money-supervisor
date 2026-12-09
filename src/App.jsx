import React, { useEffect, useState } from "react";
import { Search, ShieldCheck } from "lucide-react";
import { App as DomainApp } from "../js/app.js";
import { LandingView } from "./components/LandingView.jsx";
import { Sidebar } from "./components/Sidebar.jsx";
import { DashboardView } from "./components/DashboardView.jsx";
import { WorkspaceView } from "./components/WorkspaceView.jsx";
import { TransactionsView } from "./components/TransactionsView.jsx";
import { ReconciliationView } from "./components/ReconciliationView.jsx";
import { NetworkView } from "./components/NetworkView.jsx";

const VIEW_TITLES = {
  dashboard: "Supervision Report",
  workspace: "Agent Workspace",
  transactions: "Transaction Intelligence",
  reconciliation: "Ledger Reconciliation",
  network: "Open Agent Network",
};

export function AppRoot() {
  const [ui, setUi] = useState(() => DomainApp.page.getUiSnapshot());

  useEffect(() => {
    const unsub = DomainApp.page.subscribe((next) => setUi(next));
    // Signal site.js that React has mounted #agent-app, #trace-timeline, etc.
    if (typeof window !== "undefined") {
      window.__amsDomReady = true;
      if (typeof window.__amsBootAssistant === "function") {
        void window.__amsBootAssistant();
      }
      window.dispatchEvent(new CustomEvent("ams:mounted"));
    }
    return unsub;
  }, []);

  const summary = DomainApp.page.getBusinessSummary({ provider: ui.dashboardProvider });
  const reconReport = DomainApp.page.getReconciliationReport({ provider: "ALL" });

  const handleNavigate = (view) => DomainApp.page.switchView(view);
  const handleRunDailyAudit = (promptText) => {
    DomainApp.page.launchDemoQuery(
      promptText || "Prepare my daily mobile money business report and identify any reconciliation discrepancies.",
    );
  };

  return (
    <>
      <div className="synthetic-strip" role="banner">
        <span className="synthetic-pill">SYNTHETIC DEMONSTRATION DATA</span>
        <span>
          Fictional Ugandan MTN MoMo &amp; Airtel Money dataset (2026-11-18, UGX) · Read-only supervision · Open Agentic Web MVP 0.3
        </span>
      </div>

      {ui.activeView === "overview" ? (
        <LandingView onNavigate={handleNavigate} onRunAudit={handleRunDailyAudit} />
      ) : null}

      {/* Keep app shell + WorkspaceView mounted when activeView !== overview,
          and keep WorkspaceView mounted even on overview (via hidden container)
          so #agent-app runtime session & trace never reset across view changes. */}
      <div className="app-shell" hidden={ui.activeView === "overview"}>
        <Sidebar
          activeView={ui.activeView}
          onNavigate={handleNavigate}
          onRunDailyReport={() => handleRunDailyAudit()}
        />

        <main className="app-main">
          <header className="app-header">
            <div>
              <h2 id="dashboard-heading">{VIEW_TITLES[ui.activeView] || "Agentic Money Supervisor"}</h2>
              <p className="app-header-date">
                Wednesday, November 18, 2026 · {DomainApp.page.dataset.businessName}
              </p>
            </div>

            <div className="app-header-actions">
              <button
                type="button"
                className="icon-circle-btn"
                title="Search transactions"
                aria-label="Search transactions"
                onClick={() => handleNavigate("transactions")}
              >
                <Search size={17} />
              </button>
              <div className="operator-chip">
                <div className="operator-avatar" aria-hidden="true">
                  <ShieldCheck size={15} />
                </div>
                <div className="operator-meta">
                  <strong>Supervisor Mode</strong>
                  <span>Read-Only · Synthetic Demo</span>
                </div>
              </div>
            </div>
          </header>

          {ui.activeView === "dashboard" ? (
            <DashboardView
              summary={summary}
              provider={ui.dashboardProvider}
              onProviderChange={(p) => DomainApp.page.setDashboardProvider(p)}
              onNavigate={handleNavigate}
            />
          ) : null}

          <WorkspaceView hidden={ui.activeView !== "workspace"} />

          {ui.activeView === "transactions" ? (
            <TransactionsView
              dataset={DomainApp.page.dataset}
              filters={ui.txnFilters}
              selectedRecordId={ui.selectedRecordId}
              onFilterChange={(f) => DomainApp.page.setTransactionFilters(f)}
              onSelectRecord={(id) => DomainApp.page.selectRecord(id)}
            />
          ) : null}

          {ui.activeView === "reconciliation" ? (
            <ReconciliationView
              report={reconReport}
              onInspectTxn={(id) => DomainApp.page.inspectRecordById(id)}
            />
          ) : null}

          {ui.activeView === "network" ? <NetworkView /> : null}
        </main>
      </div>
    </>
  );
}
