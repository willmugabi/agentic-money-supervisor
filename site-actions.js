// Registers read-only local financial supervision tools with the Open Agentic Web runtime.
// All financial calculations are deterministic and strictly read-only (effect: "read").
import { App } from "./js/app.js";

class SiteActions {
  static registerActions(actions) {
    actions.register(SiteActions.getPlatformOverviewAction());
    actions.register(SiteActions.getTransactionsAnalysisAction());
    actions.register(SiteActions.getReconciliationReportAction());
    actions.register(SiteActions.getBusinessSummaryAction());
    actions.register(SiteActions.getOperationsGuideAction());
  }

  static getPlatformOverviewAction() {
    return {
      name: "get_platform_overview",
      description: "Read platform scope, synthetic dataset metadata, operating hours, evidence categories, and unsupported operations. Call when explaining capabilities or declining unsupported requests.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: () => App.page.getPlatformOverview(),
    };
  }

  static getTransactionsAnalysisAction() {
    return {
      name: "get_transactions_analysis",
      description: "Analyze synthetic UGX mobile money transactions with deterministic totals for deposits, withdrawals, all 10 categories, cash/e-money movement, and flagged records.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          provider: {
            type: "string",
            enum: ["ALL", "MTN_MOMO", "AIRTEL_MONEY"],
            description: "Optional provider filter: ALL, MTN_MOMO, or AIRTEL_MONEY.",
          },
          category: {
            type: "string",
            enum: [
              "ALL",
              "CASH_DEPOSIT",
              "CASH_WITHDRAWAL",
              "FEE",
              "AIRTIME",
              "BUNDLE",
              "MERCHANT",
              "BILL_PAYMENT",
              "REVERSAL",
              "BALANCE_NOTICE",
              "UNKNOWN",
            ],
            description: "Optional category filter.",
          },
          flaggedOnly: {
            type: "boolean",
            description: "When true, return only unmatched, reversal, or uncertain records.",
          },
        },
      },
      execute: (args) => App.page.getTransactionsAnalysis(args || {}),
    };
  }

  static getReconciliationReportAction() {
    return {
      name: "get_reconciliation_report",
      description: "Run deterministic cash-drawer and e-money float reconciliation comparing opening, expected, and recorded closing balances, unmatched entries, duplicates, and reversals.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          provider: {
            type: "string",
            enum: ["ALL", "MTN_MOMO", "AIRTEL_MONEY"],
            description: "Optional provider scope: ALL, MTN_MOMO, or AIRTEL_MONEY.",
          },
        },
      },
      execute: (args) => App.page.getReconciliationReport(args || {}),
    };
  }

  static getBusinessSummaryAction() {
    return {
      name: "get_business_summary",
      description: "Compute deterministic daily business intelligence summary including deposits, withdrawals, net fees, MTN vs. Airtel share, unusual activity, and operational insights.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          provider: {
            type: "string",
            enum: ["ALL", "MTN_MOMO", "AIRTEL_MONEY"],
            description: "Optional provider scope: ALL, MTN_MOMO, or AIRTEL_MONEY.",
          },
        },
      },
      execute: (args) => App.page.getBusinessSummary(args || {}),
    };
  }

  static getOperationsGuideAction() {
    return {
      name: "get_operations_guide",
      description: "Retrieve platform workflow guidance, reconciliation terminology, common Ugandan mobile money operational issues, and agent network structure.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          topic: {
            type: "string",
            enum: ["all", "overview", "reconciliation", "mobile_money", "agent_network"],
            description: "Guide topic: all, overview, reconciliation, mobile_money, or agent_network.",
          },
        },
      },
      execute: (args) => App.page.getOperationsGuide(args || {}),
    };
  }
}

export const registerActions = SiteActions.registerActions;
