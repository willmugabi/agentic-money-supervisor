/**
 * Operations & Platform Guidance Knowledge Module.
 *
 * Kept out of HOCON prompt text so agents retrieve factual platform
 * capabilities, limits, and Ugandan mobile money operational guidance via tool calls.
 */

const PLATFORM_GUIDE = {
  overview: {
    title: "How Agentic Money Supervisor Works",
    summary: "Agentic Money Supervisor is an Open Agentic Web MVP Profile 0.3 financial intelligence platform for Ugandan mobile money operators.",
    architecture: "It publishes a declarative 5-agent HOCON/JSON network (money_supervisor front agent plus 4 specialist agents) executed directly in your browser.",
    modes: {
      deterministicDemoMode: "Runs genuine multi-agent delegation in the browser runtime using a local scripted orchestrator (no paid API key required). Deterministic financial tools compute all UGX totals and reconciliation math.",
      liveLlmByokMode: "Uses your selected OpenAI-compatible router (such as Otari or OpenRouter) and your browser-local API key to drive the same 5-agent network and read-only financial tools.",
    },
    evidenceDistinction: [
      "VERIFIED CALCULATION: Integer UGX totals, counts, cash/e-money movements, and ledger differences computed by deterministic JS functions.",
      "SYNTHETIC DEMONSTRATION DATA: Fictional Ugandan MTN MoMo and Airtel Money records dated 2026-11-18; never real customer data.",
      "AI / ORCHESTRATED EXPLANATION: Narrative synthesis produced by the agent network strictly from tool outputs.",
      "REQUIRES REVIEW / UNCERTAIN: Reversals, duplicate suspects, unmatched entries, and UNKNOWN SMS items held out of automated settlements.",
    ],
    unsupportedCapabilities: [
      "Cannot execute live MTN MoMo or Airtel Money transfers or disbursements.",
      "Cannot edit, delete, or overwrite financial records or closing balances.",
      "Cannot connect to live telecom APIs, bank accounts, or external Liyap databases.",
      "Cannot mark an account RECONCILED when discrepancies, unmatched items, reversals, or uncertain records exist.",
    ],
  },
  reconciliation: {
    title: "Mobile Money Reconciliation Terminology & Accounting Rules",
    terms: [
      { term: "Cash Drawer", meaning: "Physical UGX banknotes held at the agent counter. Increases on customer deposits, airtime/bundle/bill/merchant cash sales; decreases on customer cash withdrawals." },
      { term: "E-Money Float", meaning: "Electronic value held on MTN MoMo or Airtel Money agent SIMs. Decreases when customers deposit cash (agent sends e-money) and increases when customers withdraw cash (customer sends e-money to agent)." },
      { term: "Expected Closing Balance", meaning: "Opening Balance + Verified Net Movement computed deterministically from matched records." },
      { term: "Recorded Closing Balance", meaning: "Physical cash count or provider SIM balance statement observed at end of shift." },
      { term: "Difference (Shortage / Surplus)", meaning: "Recorded Closing minus Expected Closing. Negative = shortage; Positive = surplus relative to the e-money ledger." },
      { term: "Unmatched Record", meaning: "An e-money SMS transaction missing from the counter cash book (e.g., TXN-034) or a cash book entry missing a provider e-money confirmation (e.g., CASH-ONLY-01)." },
      { term: "Reversal Hold Policy", meaning: "REVERSAL records are never netted automatically; they remain flagged REVERSAL_REVIEW until confirmed against provider settlement." },
    ],
  },
  mobile_money: {
    title: "Common Ugandan Mobile Money Operational Issues",
    issues: [
      { issue: "Double-tap / Duplicate Deposits", symptom: "Two identical deposits to the same customer within seconds/minutes (e.g., TXN-019 and TXN-020).", action: "Check customer confirmation SMS and physical cash received before initiating a reversal." },
      { issue: "Unlogged Cash Payouts", symptom: "E-money withdrawal credit received on SIM without a corresponding counter cash-book line (e.g., TXN-034).", action: "Verify CCTV/counter log and confirm whether cash left the drawer." },
      { issue: "Delayed Provider SMS / Float Deduction", symptom: "Customer handed cash at counter (CASH-ONLY-01) while e-money confirmation SMS failed or lagged.", action: "Query mini-statement on the provider SIM before re-sending value." },
      { issue: "Off-Hours & High-Value Float Risk", symptom: "Large withdrawals (TXN-028) or late-night transactions outside 07:00-20:00 EAT (TXN-039, TXN-040).", action: "Require supervisor sign-off and ID verification for transactions >= UGX 1,500,000 or outside operating hours." },
    ],
  },
  agent_network: {
    title: "5-Agent Open Agentic Web Topology",
    agents: [
      { name: "money_supervisor", role: "Front agent & coordinator", delegatesTo: ["transaction_intelligence", "reconciliation_specialist", "business_intelligence", "operations_support"] },
      { name: "transaction_intelligence", role: "Category classification, deposits/withdrawals, pattern & uncertain record analyst", tool: "website_get_transactions_analysis" },
      { name: "reconciliation_specialist", role: "Cash vs. e-money float balance verifier & discrepancy investigator", tool: "website_get_reconciliation_report" },
      { name: "business_intelligence", role: "Daily performance, provider share, income/expense & operational insights", tool: "website_get_business_summary" },
      { name: "operations_support", role: "Platform workflow, reconciliation terminology & troubleshooting guide", tool: "website_get_operations_guide" },
    ],
    artifacts: [
      "agent-manifest.json",
      "money_supervisor.network.json",
      "money_supervisor.hocon",
      "links.json",
      "agent-mcp.json",
      ".well-known/nsdeploy.json",
      ".well-known/nsdeploy-agent.json",
      "bridge/action-bridge.html",
      "bridge/agent-manifest.json",
      "bridge/bridge-actions.js",
    ],
  },
};

export class OperationsGuide {
  static getGuide(topic = "all") {
    const normalized = String(topic || "all").toLowerCase();
    if (normalized === "all") {
      return {
        dataLabel: "SYNTHETIC DEMONSTRATION DATA",
        topic: "all",
        ...PLATFORM_GUIDE,
      };
    }
    if (Object.hasOwn(PLATFORM_GUIDE, normalized)) {
      return {
        dataLabel: "SYNTHETIC DEMONSTRATION DATA",
        topic: normalized,
        content: PLATFORM_GUIDE[normalized],
      };
    }
    return {
      dataLabel: "SYNTHETIC DEMONSTRATION DATA",
      topic: "all",
      ...PLATFORM_GUIDE,
    };
  }
}
