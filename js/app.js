import { SYNTHETIC_DATASET } from "./synthetic-data.js";
import { FinancialEngine } from "./financial-engine.js";
import { OperationsGuide } from "./operations-guide.js";

const VIEW_IDS = ["overview", "dashboard", "workspace", "transactions", "reconciliation", "network"];

export class MoneySupervisorPage {
  constructor() {
    this.dataset = SYNTHETIC_DATASET;
    this.activeView = "overview";
    this.dashboardProvider = "ALL";
    this.txnFilters = {
      provider: "ALL",
      category: "ALL",
      flaggedOnly: false,
      search: "",
    };
    this.selectedRecordId = "TXN-034";
    this.listeners = new Set();
    this.pendingDemoPrompt = null;

    if (typeof window !== "undefined") {
      const hashView = window.location.hash.replace(/^#/, "");
      if (VIEW_IDS.includes(hashView)) {
        this.activeView = hashView;
      }
      window.addEventListener("hashchange", () => {
        const next = window.location.hash.replace(/^#/, "");
        if (VIEW_IDS.includes(next) && next !== this.activeView) {
          this.switchView(next, false);
        }
      });
    }
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  emit() {
    const snapshot = this.getUiSnapshot();
    for (const listener of this.listeners) {
      listener(snapshot);
    }
  }

  getUiSnapshot() {
    return {
      activeView: this.activeView,
      dashboardProvider: this.dashboardProvider,
      txnFilters: { ...this.txnFilters },
      selectedRecordId: this.selectedRecordId,
      pendingDemoPrompt: this.pendingDemoPrompt,
    };
  }

  switchView(view, updateHash = true) {
    if (!VIEW_IDS.includes(view)) return;
    this.activeView = view;
    if (updateHash && typeof window !== "undefined" && typeof history !== "undefined") {
      try {
        history.replaceState(null, "", `#${view}`);
      } catch {
        // Ignore history restrictions.
      }
    }
    this.emit();
  }

  setDashboardProvider(provider) {
    this.dashboardProvider = provider || "ALL";
    this.emit();
  }

  setTransactionFilters(nextFilters) {
    this.txnFilters = { ...this.txnFilters, ...nextFilters };
    this.emit();
  }

  selectRecord(recordId) {
    this.selectedRecordId = recordId;
    this.emit();
  }

  inspectRecordById(recordId) {
    if (recordId === "CASH-ONLY-01") {
      this.switchView("reconciliation");
      return;
    }
    const found = this.dataset.transactions.find((t) => t.id === recordId);
    if (!found) return;
    this.txnFilters = {
      provider: "ALL",
      category: "ALL",
      flaggedOnly: false,
      search: "",
    };
    this.selectedRecordId = found.id;
    this.switchView("transactions");
  }

  launchDemoQuery(promptText) {
    this.pendingDemoPrompt = promptText;
    this.switchView("workspace");
    if (typeof window !== "undefined" && typeof window.__amsRunDemoPrompt === "function") {
      window.__amsRunDemoPrompt(promptText);
      this.pendingDemoPrompt = null;
    }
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
}

export class App {
  static page = (() => {
    if (!globalThis.__amsAppPage) {
      globalThis.__amsAppPage = new MoneySupervisorPage();
    }
    return globalThis.__amsAppPage;
  })();
}
