// Shared read-only bridge actions exposed to authorized Open Agentic Web callers.
// Uses pure deterministic modules with zero DOM access and strictly synthetic public demo data.
import { SYNTHETIC_DATASET } from "../js/synthetic-data.js";
import { FinancialEngine } from "../js/financial-engine.js";
import { OperationsGuide } from "../js/operations-guide.js";

class BridgeActions {
  // Public synthetic demonstration data only; zero personal or private customer records,
  // and zero write/irreversible actions. Safe to share read-only with Open Agentic Web callers.
  static EVERY_SITE = ["*"];

  static registerActions(actions) {
    actions.register({
      name: "get_platform_overview",
      description: "Read platform scope, synthetic dataset metadata, operating hours, evidence categories, and unsupported operations.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: () => ({
        dataLabel: SYNTHETIC_DATASET.dataLabel,
        businessName: SYNTHETIC_DATASET.businessName,
        operatingDate: SYNTHETIC_DATASET.operatingDate,
        currency: SYNTHETIC_DATASET.currency,
        businessHours: SYNTHETIC_DATASET.businessHours,
        providers: SYNTHETIC_DATASET.providers,
        categories: SYNTHETIC_DATASET.categories,
        overview: OperationsGuide.getGuide("overview").content,
      }),
    });

    actions.register({
      name: "get_transactions_analysis",
      description: "Analyze synthetic UGX mobile money transactions with deterministic totals for deposits, withdrawals, all 10 categories, cash/e-money movement, and flagged records.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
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
      execute: (args = {}) => {
        const filtered = FinancialEngine.filterTransactions(SYNTHETIC_DATASET.transactions, args);
        return {
          dataLabel: SYNTHETIC_DATASET.dataLabel,
          operatingDate: SYNTHETIC_DATASET.operatingDate,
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
      },
    });

    actions.register({
      name: "get_reconciliation_report",
      description: "Run deterministic cash-drawer and e-money float reconciliation comparing opening, expected, and recorded closing balances, unmatched entries, duplicates, and reversals.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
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
      execute: (args = {}) => FinancialEngine.reconcileLedger(SYNTHETIC_DATASET, args.provider || "ALL"),
    });

    actions.register({
      name: "get_business_summary",
      description: "Compute deterministic daily business intelligence summary including deposits, withdrawals, net fees, MTN vs. Airtel share, unusual activity, and operational insights.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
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
      execute: (args = {}) => FinancialEngine.generateDailySummary(SYNTHETIC_DATASET, args.provider || "ALL"),
    });

    actions.register({
      name: "get_operations_guide",
      description: "Retrieve platform workflow guidance, reconciliation terminology, common Ugandan mobile money operational issues, and agent network structure.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          topic: {
            type: "string",
            enum: ["all", "overview", "reconciliation", "mobile_money", "agent_network"],
            description: "Guide topic.",
          },
        },
      },
      execute: (args = {}) => OperationsGuide.getGuide(args.topic || "all"),
    });
  }
}

export const registerActions = BridgeActions.registerActions;
