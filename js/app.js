import { SYNTHETIC_DATASET } from "./synthetic-data.js";
import { FinancialEngine } from "./financial-engine.js";
import { OperationsGuide } from "./operations-guide.js";

const VIEW_IDS = ["overview", "workspace", "dashboard", "transactions", "reconciliation", "network"];

function el(tag, className = "", text = "") {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== "") node.textContent = String(text);
  return node;
}

function makeBadge(text, variant = "navy") {
  return el("span", `badge badge-${variant}`, text);
}

export class MoneySupervisorPage {
  constructor() {
    this.dataset = SYNTHETIC_DATASET;
    this.activeView = "overview";
    this.selectedRecordId = null;
    this.navButtons = new Map();
    this.panels = new Map();
    this.initDom();
  }

  getPlatformOverview() {
    return {
      dataLabel: this.dataset.dataLabel,
      businessName: this.dataset.businessName,
      operatingDate: this.dataset.operatingDate,
      currency: this.dataset.currency,
      businessHours: this.dataset.businessHours,
      providers: this.dataset.providers,
      categories: this.dataset.categories,
      overview: OperationsGuide.getGuide("overview").content,
    };
  }

  getTransactionsAnalysis(args = {}) {
    const filtered = FinancialEngine.filterTransactions(this.dataset.transactions, args);
    return {
      dataLabel: this.dataset.dataLabel,
      operatingDate: this.dataset.operatingDate,
      filters: {
        provider: args.provider || "ALL",
        category: args.category || "ALL",
        flaggedOnly: Boolean(args.flaggedOnly),
      },
      counts: FinancialEngine.calculateTransactionCount(filtered),
      deposits: FinancialEngine.calculateTotalDeposits(filtered),
      withdrawals: FinancialEngine.calculateTotalWithdrawals(filtered),
      categoryTotals: FinancialEngine.calculateCategoryTotals(filtered),
      cashMovement: FinancialEngine.calculateGrossCashMovement(filtered),
      emoneyMovement: FinancialEngine.calculateElectronicMoneyMovement(filtered),
      fees: FinancialEngine.calculateFeeTotals(filtered),
      possibleDuplicates: FinancialEngine.detectPossibleDuplicates(filtered),
      unusualActivity: FinancialEngine.detectUnusualActivity(filtered),
      records: filtered,
    };
  }

  getReconciliationReport(args = {}) {
    return FinancialEngine.reconcileLedger(this.dataset, args.provider || "ALL");
  }

  getBusinessSummary(args = {}) {
    return FinancialEngine.generateDailySummary(this.dataset, args.provider || "ALL");
  }

  getOperationsGuide(args = {}) {
    return OperationsGuide.getGuide(args.topic || "all");
  }

  initDom() {
    if (typeof document === "undefined") return;

    for (const view of VIEW_IDS) {
      const btn = document.getElementById(`nav-${view}`);
      const panel = document.getElementById(`panel-${view}`);
      if (btn && panel) {
        this.navButtons.set(view, btn);
        this.panels.set(view, panel);
        btn.addEventListener("click", () => this.switchView(view));
      }
    }

    document.getElementById("cta-open-workspace")?.addEventListener("click", () => this.switchView("workspace"));
    document.getElementById("cta-open-dashboard")?.addEventListener("click", () => this.switchView("dashboard"));
    document.getElementById("cta-open-network")?.addEventListener("click", () => this.switchView("network"));

    const dashProvider = document.getElementById("dashboard-provider-select");
    if (dashProvider) {
      if (!dashProvider.value) dashProvider.value = "ALL";
      dashProvider.addEventListener("change", () => this.renderDashboard());
    }

    const txnProv = document.getElementById("txn-filter-provider");
    const txnCat = document.getElementById("txn-filter-category");
    const txnFlag = document.getElementById("txn-filter-flagged");
    const txnSearch = document.getElementById("txn-filter-search");
    if (txnProv) {
      if (!txnProv.value) txnProv.value = "ALL";
      txnProv.addEventListener("change", () => this.renderTransactions());
    }
    if (txnCat) {
      if (!txnCat.value) txnCat.value = "ALL";
      txnCat.addEventListener("change", () => this.renderTransactions());
    }
    txnFlag?.addEventListener("change", () => this.renderTransactions());
    txnSearch?.addEventListener("input", () => this.renderTransactions());

    document.getElementById("inspect-manifest-btn")?.addEventListener("click", () => this.loadArtifact("./agent-manifest.json"));
    document.getElementById("inspect-network-btn")?.addEventListener("click", () => this.loadArtifact("./money_supervisor.network.json"));
    document.getElementById("inspect-links-btn")?.addEventListener("click", () => this.loadArtifact("./links.json"));

    if (typeof window !== "undefined") {
      const hashView = window.location.hash.replace(/^#/, "");
      if (VIEW_IDS.includes(hashView)) {
        this.activeView = hashView;
      }
      window.addEventListener("hashchange", () => {
        const next = window.location.hash.replace(/^#/, "");
        if (VIEW_IDS.includes(next)) {
          this.switchView(next, false);
        }
      });
    }

    this.switchView(this.activeView, false);
    this.renderDashboard();
    this.renderTransactions();
    this.renderReconciliation();
    this.renderNetworkInfo();
  }

  switchView(view, updateHash = true) {
    if (!VIEW_IDS.includes(view)) return;
    this.activeView = view;
    for (const id of VIEW_IDS) {
      const btn = this.navButtons.get(id);
      const panel = this.panels.get(id);
      if (btn) btn.className = id === view ? "nav-btn active" : "nav-btn";
      if (panel) panel.hidden = id !== view;
    }
    if (updateHash && typeof window !== "undefined" && typeof history !== "undefined") {
      try {
        history.replaceState(null, "", `#${view}`);
      } catch {
        // Ignore history errors in restricted contexts.
      }
    }
  }

  inspectRecordById(recordId) {
    if (recordId === "CASH-ONLY-01") {
      this.switchView("reconciliation");
      return;
    }
    const found = this.dataset.transactions.find((t) => t.id === recordId);
    if (!found) return;
    const txnProv = document.getElementById("txn-filter-provider");
    const txnCat = document.getElementById("txn-filter-category");
    const txnFlag = document.getElementById("txn-filter-flagged");
    const txnSearch = document.getElementById("txn-filter-search");
    if (txnProv) txnProv.value = "ALL";
    if (txnCat) txnCat.value = "ALL";
    if (txnFlag) txnFlag.checked = false;
    if (txnSearch) txnSearch.value = "";
    this.selectedRecordId = found.id;
    this.renderTransactions();
    this.switchView("transactions");
  }

  renderDashboard() {
    const provider = document.getElementById("dashboard-provider-select")?.value || "ALL";
    const summary = this.getBusinessSummary({ provider });

    const kpiContainer = document.getElementById("dashboard-kpis");
    if (kpiContainer) {
      const cards = [
        {
          label: "Total Deposits",
          val: summary.deposits.formattedUgx,
          sub: `${summary.deposits.count} verified deposit txns`,
        },
        {
          label: "Total Withdrawals",
          val: summary.withdrawals.formattedUgx,
          sub: `${summary.withdrawals.count} withdrawal txns (incl. TXN-034)`,
        },
        {
          label: "Net Fee Income",
          val: summary.fees.formattedNetFeeUgx,
          sub: `Earned ${summary.fees.formattedCommissionsEarnedUgx} · Charges ${summary.fees.formattedChargesPaidUgx}`,
        },
        {
          label: "Reconciliation Status",
          val: summary.reconciliationSummary.status,
          sub: `${summary.reconciliationSummary.unmatchedEmoneyCount + summary.reconciliationSummary.unmatchedCashBookCount} unmatched · ${summary.reconciliationSummary.reversalCount} reversals`,
        },
      ];
      kpiContainer.replaceChildren(
        ...cards.map((c) => {
          const card = el("div", "kpi-card");
          card.append(
            el("div", "kpi-label", c.label),
            el("div", "kpi-val", c.val),
            el("div", "kpi-sub", c.sub),
          );
          return card;
        }),
      );
    }

    const providersBox = document.getElementById("dashboard-providers");
    if (providersBox) {
      const table = el("table", "data-table");
      const thead = el("thead");
      const headRow = el("tr");
      for (const h of ["Provider", "Count", "Gross Volume", "Deposits", "Withdrawals"]) {
        headRow.append(el("th", h === "Provider" ? "" : "num", h));
      }
      thead.append(headRow);
      const tbody = el("tbody");
      for (const [name, p] of Object.entries(summary.providerComparison)) {
        const row = el("tr");
        row.append(
          el("td", "", name),
          el("td", "num", String(p.count)),
          el("td", "num", p.formattedGrossVolumeUgx),
          el("td", "num", FinancialEngine.formatUgx(p.depositsUgx)),
          el("td", "num", FinancialEngine.formatUgx(p.withdrawalsUgx)),
        );
        tbody.append(row);
      }
      table.append(thead, tbody);
      const movementNote = el(
        "p",
        "muted small",
        `Cash Movement: In ${summary.cashMovement.formattedCashInUgx} / Out ${summary.cashMovement.formattedCashOutUgx} / Net ${summary.cashMovement.formattedNetCashMovementUgx}. E-Money Net: ${summary.emoneyMovement.formattedNetEmoneyMovementUgx}.`,
      );
      providersBox.replaceChildren(table, movementNote);
    }

    const insightsBox = document.getElementById("dashboard-insights");
    if (insightsBox) {
      const list = el("ul", "clean-list");
      for (const item of summary.insights) {
        list.append(el("li", "", item));
      }
      const note = el("p", "muted small", summary.calculationBoundaryNote);
      insightsBox.replaceChildren(list, note);
    }

    const categoriesBox = document.getElementById("dashboard-categories");
    if (categoriesBox) {
      const table = el("table", "data-table");
      const thead = el("thead");
      const hr = el("tr");
      for (const h of ["Category", "Count", "Total (UGX)", "Source Record IDs"]) {
        hr.append(el("th", h === "Count" || h === "Total (UGX)" ? "num" : "", h));
      }
      thead.append(hr);
      const tbody = el("tbody");
      for (const cat of summary.categoryTotals) {
        const row = el("tr");
        row.append(
          el("td", "", cat.category),
          el("td", "num", String(cat.count)),
          el("td", "num", cat.formattedUgx),
          el("td", "small muted", cat.recordIds.join(", ") || "—"),
        );
        tbody.append(row);
      }
      table.append(thead, tbody);
      categoriesBox.replaceChildren(table);
    }
  }

  renderTransactions() {
    const provider = document.getElementById("txn-filter-provider")?.value || "ALL";
    const category = document.getElementById("txn-filter-category")?.value || "ALL";
    const flaggedOnly = Boolean(document.getElementById("txn-filter-flagged")?.checked);
    const search = document.getElementById("txn-filter-search")?.value || "";

    const records = FinancialEngine.filterTransactions(this.dataset.transactions, {
      provider,
      category,
      flaggedOnly,
      search,
    });

    const summaryEl = document.getElementById("transactions-summary");
    if (summaryEl) {
      summaryEl.textContent = `Showing ${records.length} of ${this.dataset.transactions.length} synthetic records (${this.dataset.operatingDate}).`;
    }

    const tbody = document.getElementById("txn-table-body");
    if (tbody) {
      const rows = records.map((txn) => {
        const row = el(
          "tr",
          txn.id === this.selectedRecordId ? "clickable-row selected-row" : "clickable-row",
        );
        const statusCell = el("td");
        const statusVariant = txn.classificationStatus === "VERIFIED"
          ? "green"
          : (txn.classificationStatus === "REVERSAL_REVIEW" ? "amber" : "red");
        statusCell.append(makeBadge(txn.classificationStatus, statusVariant));

        const cashCell = el("td");
        cashCell.append(
          txn.cashBookMatched
            ? makeBadge(txn.cashBookId || "MATCHED", "navy")
            : makeBadge("UNMATCHED", "red"),
        );

        row.append(
          el("td", "", txn.id),
          el("td", "", txn.timeEat),
          el("td", "", txn.provider),
          el("td", "", txn.category),
          el("td", "num", FinancialEngine.formatUgx(txn.amountUgx)),
          statusCell,
          cashCell,
        );
        row.addEventListener("click", () => {
          this.selectedRecordId = txn.id;
          this.renderTransactions();
        });
        return row;
      });
      tbody.replaceChildren(...rows);
    }

    const selected = this.dataset.transactions.find((t) => t.id === this.selectedRecordId) || records[0] || null;
    const detail = document.getElementById("txn-evidence-detail");
    if (detail) {
      if (!selected) {
        detail.textContent = "No transaction matches the current filters.";
      } else {
        const dl = el("dl", "evidence-dl");
        const fields = [
          ["Record ID", selected.id],
          ["Dataset", this.dataset.dataLabel],
          ["Timestamp", selected.timestamp],
          ["Provider", selected.provider],
          ["Category", selected.category],
          ["Amount", FinancialEngine.formatUgx(selected.amountUgx)],
          ["Channel", selected.settlementChannel],
          ["Counterparty", selected.counterparty],
          ["Reference", selected.reference],
          ["Cash Book", selected.cashBookMatched ? `Matched (${selected.cashBookId})` : "UNMATCHED (missing counter entry)"],
          ["Status", selected.classificationStatus],
          ["Narration", selected.narration],
        ];
        for (const [k, v] of fields) {
          dl.append(el("dt", "", k), el("dd", "", v));
        }
        detail.replaceChildren(dl);
      }
    }
  }

  renderReconciliation() {
    const report = this.getReconciliationReport({ provider: "ALL" });
    const badge = document.getElementById("recon-status-badge");
    if (badge) {
      badge.textContent = report.status;
      badge.className = report.status === "RECONCILED" ? "badge badge-green" : "badge badge-red";
    }

    const accountsBox = document.getElementById("recon-accounts");
    if (accountsBox) {
      const table = el("table", "data-table");
      const thead = el("thead");
      const hr = el("tr");
      for (const h of ["Account", "Opening", "Net Movement", "Expected Closing", "Recorded Closing", "Difference", "Status"]) {
        const isNum = !["Account", "Status"].includes(h);
        hr.append(el("th", isNum ? "num" : "", h));
      }
      thead.append(hr);
      const tbody = el("tbody");
      for (const acct of report.accounts) {
        const row = el("tr");
        const statusCell = el("td");
        const variant = acct.status === "MATCHED" ? "green" : (acct.status === "SURPLUS" ? "amber" : "red");
        statusCell.append(makeBadge(acct.status, variant));
        row.append(
          el("td", "", acct.account),
          el("td", "num", acct.formattedOpeningUgx),
          el("td", "num", acct.formattedNetMovementUgx),
          el("td", "num", acct.formattedExpectedClosingUgx),
          el("td", "num", acct.formattedRecordedClosingUgx),
          el("td", "num", acct.formattedDifferenceUgx),
          statusCell,
        );
        tbody.append(row);
      }
      table.append(thead, tbody);
      accountsBox.replaceChildren(table);
    }

    const unmatchedBox = document.getElementById("recon-unmatched");
    if (unmatchedBox) {
      const list = el("ul", "clean-list");
      for (const item of report.unmatchedEmoneyRecords) {
        list.append(el("li", "", `${item.id} (${item.provider}, ${item.category}, ${item.formattedAmountUgx} at ${item.timeEat}): ${item.reason}`));
      }
      for (const item of report.unmatchedCashBookRecords) {
        list.append(el("li", "", `${item.cashBookId} (${item.provider}, ${item.category}, ${item.formattedAmountUgx} at ${item.timeEat}): ${item.note}`));
      }
      unmatchedBox.replaceChildren(list);
    }

    const anomaliesBox = document.getElementById("recon-anomalies");
    if (anomaliesBox) {
      const list = el("ul", "clean-list");
      for (const dup of report.possibleDuplicates) {
        list.append(el("li", "", `Possible Duplicate ${dup.pairIds.join(" & ")}: ${dup.reason}`));
      }
      for (const rev of report.reversalWarnings) {
        list.append(el("li", "", `Reversal Warning ${rev.id} (${rev.provider}, ${rev.formattedAmountUgx}): ${rev.reason}`));
      }
      for (const unc of report.uncertainRecords) {
        list.append(el("li", "", `Uncertain Record ${unc.id} (${unc.provider}, ${unc.formattedAmountUgx}): ${unc.narration}`));
      }
      anomaliesBox.replaceChildren(list);
    }

    const explainBox = document.getElementById("recon-explanations");
    if (explainBox) {
      const list = el("ul", "clean-list");
      for (const exp of report.explanations) {
        list.append(el("li", "", exp));
      }
      explainBox.replaceChildren(list);
    }
  }

  renderNetworkInfo() {
    const grid = document.getElementById("network-agents-grid");
    if (!grid) return;
    const guide = OperationsGuide.getGuide("agent_network").content;
    const cards = guide.agents.map((agent) => {
      const card = el("article", "card");
      card.append(
        makeBadge(agent.delegatesTo ? "Front Agent" : "Specialist Agent", agent.delegatesTo ? "gold" : "blue"),
        el("h3", "", agent.name),
        el("p", "", agent.role),
        el(
          "p",
          "muted small",
          agent.delegatesTo
            ? `Delegates to: ${agent.delegatesTo.join(", ")}`
            : `Primary tool: ${agent.tool}`,
        ),
      );
      return card;
    });
    grid.replaceChildren(...cards);
  }

  async loadArtifact(url) {
    const preview = document.getElementById("artifact-preview");
    if (!preview || typeof fetch !== "function") return;
    preview.textContent = `Loading ${url}...`;
    try {
      const res = await fetch(url, { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const text = await res.text();
      preview.textContent = text;
    } catch (error) {
      preview.textContent = `Could not load ${url}: ${error.message}`;
    }
  }
}

export class App {
  static page = new MoneySupervisorPage();
}
