/**
 * Deterministic Demonstration Mode Orchestrator.
 *
 * Implements the exact Open Agentic Web `llm.chat()` interface consumed by
 * `runtime/runner.js` (`runAgentManual`), driving genuine multi-agent delegation
 * and real `website_*` tool execution through the official browser runtime
 * without requiring a paid external LLM API key.
 *
 * Clearly distinguished from live LLM/BYOK sessions in all outputs.
 */

export class DeterministicDemoModel {
  constructor() {
    this.mode = "deterministic-demo";
  }

  async chat({ messages, tools = [], onContentDelta }) {
    const systemPrompt = String(messages?.[0]?.content || "");
    const agentRole = this._detectAgentRole(systemPrompt);
    const { userText, toolMessages } = this._latestTurnContext(messages || []);

    let response;
    if (agentRole === "money_supervisor") {
      response = this._handleSupervisor(userText, toolMessages, tools);
    } else {
      response = this._handleSpecialist(agentRole, userText, toolMessages);
    }

    if (response.toolCalls.length === 0 && response.content && typeof onContentDelta === "function") {
      onContentDelta(response.content);
    }
    return response;
  }

  _detectAgentRole(systemPrompt) {
    if (systemPrompt.includes("Money Supervisor front agent")) return "money_supervisor";
    if (systemPrompt.includes("Transaction Intelligence specialist")) return "transaction_intelligence";
    if (systemPrompt.includes("Reconciliation specialist")) return "reconciliation_specialist";
    if (systemPrompt.includes("Business Intelligence specialist")) return "business_intelligence";
    if (systemPrompt.includes("Operations Support specialist")) return "operations_support";
    return "money_supervisor";
  }

  _latestTurnContext(messages) {
    let lastUserIndex = -1;
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      if (messages[i].role === "user") {
        lastUserIndex = i;
        break;
      }
    }
    const userText = lastUserIndex >= 0 ? String(messages[lastUserIndex].content || "") : "";
    const toolMessages = [];
    for (let i = lastUserIndex + 1; i < messages.length; i += 1) {
      if (messages[i].role === "tool") {
        toolMessages.push(messages[i]);
      }
    }
    return { userText, toolMessages };
  }

  _detectProvider(text) {
    const lower = text.toLowerCase();
    const hasMtn = /\bmtn\b|\bmomo\b/.test(lower);
    const hasAirtel = /\bairtel\b/.test(lower);
    if (hasMtn && !hasAirtel) return "MTN_MOMO";
    if (hasAirtel && !hasMtn) return "AIRTEL_MONEY";
    return "ALL";
  }

  _isUnsupportedMutationRequest(text) {
    return /\b(transfer|send money|disburse|edit\s+txn|delete\s+txn|modify\s+balance|change\s+balance|overwrite|password|pin\b|credit\s+card|live\s+api)\b/i.test(text);
  }

  _toolCall(index, name, args) {
    return {
      id: `demo-call-${Date.now()}-${index}-${name}`,
      type: "function",
      function: {
        name,
        arguments: JSON.stringify(args),
      },
    };
  }

  _handleSupervisor(userText, toolMessages, tools) {
    const availableToolNames = new Set(tools.map((t) => t?.function?.name).filter(Boolean));
    const provider = this._detectProvider(userText);

    if (toolMessages.length === 0) {
      if (this._isUnsupportedMutationRequest(userText) && availableToolNames.has("website_get_platform_overview")) {
        return {
          content: "",
          toolCalls: [this._toolCall(1, "website_get_platform_overview", {})],
        };
      }

      const lower = userText.toLowerCase();
      const wantsDailyReport = /\b(daily|report|full|overview|all|comprehensive|discrepanc)\b/.test(lower)
        || (/\breconcil/.test(lower) && /\bbusiness\b/.test(lower));

      const calls = [];
      if (wantsDailyReport) {
        if (availableToolNames.has("transaction_intelligence")) {
          calls.push(this._toolCall(1, "transaction_intelligence", {
            request: `Analyze synthetic mobile money transactions (provider=${provider}): total deposits, total withdrawals, counts, all 10 categories, and flagged/uncertain records.`,
          }));
        }
        if (availableToolNames.has("reconciliation_specialist")) {
          calls.push(this._toolCall(2, "reconciliation_specialist", {
            request: `Reconcile cash drawer and e-money closing balances (provider=${provider}): differences, unmatched records, possible duplicates, and reversal warnings.`,
          }));
        }
        if (availableToolNames.has("business_intelligence")) {
          calls.push(this._toolCall(3, "business_intelligence", {
            request: `Generate daily business summary (provider=${provider}): fee income/charges, provider share, unusual activity, and operational recommendations.`,
          }));
        }
        if (/\b(how|explain|terminology|help)\b/.test(lower) && availableToolNames.has("operations_support")) {
          calls.push(this._toolCall(4, "operations_support", {
            request: `Provide operational guidance relevant to: ${userText}`,
          }));
        }
      } else {
        if (/\b(txn|transaction|deposit|withdrawal|category|airtime|bundle|bill|merchant|unknown|flagged)\b/.test(lower) && availableToolNames.has("transaction_intelligence")) {
          calls.push(this._toolCall(1, "transaction_intelligence", {
            request: `Analyze transactions for query (provider=${provider}): ${userText}`,
          }));
        }
        if (/\b(reconcil|discrepanc|unmatched|duplicate|reversal|shortage|surplus|balance|opening|closing)\b/.test(lower) && availableToolNames.has("reconciliation_specialist")) {
          calls.push(this._toolCall(2, "reconciliation_specialist", {
            request: `Run reconciliation check (provider=${provider}) for: ${userText}`,
          }));
        }
        if (/\b(business|trend|volume|fee|commission|income|expense|insight|recommend|unusual|summary)\b/.test(lower) && availableToolNames.has("business_intelligence")) {
          calls.push(this._toolCall(3, "business_intelligence", {
            request: `Provide business intelligence summary (provider=${provider}) for: ${userText}`,
          }));
        }
        if (/\b(how|help|work|platform|terminology|meaning|what is|support|guide|verify)\b/.test(lower) && availableToolNames.has("operations_support")) {
          calls.push(this._toolCall(4, "operations_support", {
            request: `Answer operational or platform question: ${userText}`,
          }));
        }
      }

      if (calls.length === 0) {
        if (availableToolNames.has("transaction_intelligence")) {
          calls.push(this._toolCall(1, "transaction_intelligence", { request: `Summarize transactions (provider=${provider}).` }));
        }
        if (availableToolNames.has("reconciliation_specialist")) {
          calls.push(this._toolCall(2, "reconciliation_specialist", { request: `Check reconciliation status (provider=${provider}).` }));
        }
        if (availableToolNames.has("operations_support")) {
          calls.push(this._toolCall(3, "operations_support", { request: `Provide platform guidance for: ${userText}` }));
        }
      }

      return { content: "", toolCalls: calls };
    }

    // Step 2: synthesize strictly from specialist / tool messages returned by runtime.
    const parsedByName = new Map();
    for (const msg of toolMessages) {
      let parsed = null;
      try {
        parsed = JSON.parse(msg.content);
      } catch {
        parsed = { text: String(msg.content || "") };
      }
      parsedByName.set(msg.name, parsed);
    }

    if (parsedByName.has("website_get_platform_overview")) {
      const receipt = parsedByName.get("website_get_platform_overview");
      const overview = receipt?.result?.overview || {};
      const unsupported = Array.isArray(overview.unsupportedCapabilities)
        ? overview.unsupportedCapabilities.map((item) => `- ${item}`).join("\n")
        : "- Live money transfers, record modifications, and external telecom API calls are not supported.";
      return {
        content: [
          "### Request Declined (Read-Only Safety Boundary)",
          "",
          "**Mode:** Deterministic Demo Orchestrator (not a live LLM) · **Data:** SYNTHETIC DEMONSTRATION DATA",
          "",
          "Agentic Money Supervisor cannot execute live mobile money transfers, modify or delete financial records, or connect to live telecom accounts. All platform financial tools are strictly read-only.",
          "",
          "**Explicit platform boundaries (from `website_get_platform_overview`):**",
          unsupported,
          "",
          "**What you can do here instead:** Ask for a daily mobile money business report, inspect transaction evidence, or review cash-vs-e-money reconciliation discrepancies.",
        ].join("\n"),
        toolCalls: [],
      };
    }

    const txnReport = this._extractSpecialistData(parsedByName.get("transaction_intelligence"));
    const reconReport = this._extractSpecialistData(parsedByName.get("reconciliation_specialist"));
    const biReport = this._extractSpecialistData(parsedByName.get("business_intelligence"));
    const opsReport = this._extractSpecialistData(parsedByName.get("operations_support"));

    if (txnReport && reconReport && biReport) {
      return {
        content: this._formatDailyReport(txnReport, reconReport, biReport, opsReport),
        toolCalls: [],
      };
    }

    const sections = [
      "### Agentic Money Supervisor Response",
      "**Mode:** Deterministic Demo Orchestrator (Local Runtime Delegation — Not Live LLM) · **Data:** SYNTHETIC DEMONSTRATION DATA",
      "",
      `**Executed specialist agents:** ${Array.from(parsedByName.keys()).join(", ")}`,
      "",
    ];

    for (const [name, payload] of parsedByName.entries()) {
      const text = typeof payload?.text === "string" ? payload.text : JSON.stringify(payload);
      sections.push(`#### Specialist Output: \`${name}\``);
      sections.push(this._stripEmbeddedJson(text));
      sections.push("");
    }

    return { content: sections.join("\n"), toolCalls: [] };
  }

  _handleSpecialist(agentRole, userText, toolMessages) {
    const provider = this._detectProvider(userText);

    if (toolMessages.length === 0) {
      if (agentRole === "transaction_intelligence") {
        return {
          content: "",
          toolCalls: [this._toolCall(1, "website_get_transactions_analysis", { provider, category: "ALL", flaggedOnly: false })],
        };
      }
      if (agentRole === "reconciliation_specialist") {
        return {
          content: "",
          toolCalls: [this._toolCall(1, "website_get_reconciliation_report", { provider })],
        };
      }
      if (agentRole === "business_intelligence") {
        return {
          content: "",
          toolCalls: [this._toolCall(1, "website_get_business_summary", { provider })],
        };
      }
      if (agentRole === "operations_support") {
        return {
          content: "",
          toolCalls: [this._toolCall(1, "website_get_operations_guide", { topic: "all" })],
        };
      }
    }

    const firstTool = toolMessages[0];
    let receipt = {};
    try {
      receipt = JSON.parse(firstTool?.content || "{}");
    } catch {
      receipt = { status: "unknown", error: "Unparseable tool response" };
    }

    if (receipt.status !== "succeeded" || !receipt.result) {
      return {
        content: `Specialist ${agentRole} could not complete tool call (${receipt.status || "error"}): ${receipt.error || "no result"}`,
        toolCalls: [],
      };
    }

    const data = receipt.result;
    if (agentRole === "transaction_intelligence") {
      const summary = {
        dataLabel: data.dataLabel,
        operatingDate: data.operatingDate,
        counts: data.counts,
        deposits: data.deposits,
        withdrawals: data.withdrawals,
        categoryTotals: data.categoryTotals,
        cashMovement: data.cashMovement,
        emoneyMovement: data.emoneyMovement,
        fees: data.fees,
        possibleDuplicates: data.possibleDuplicates,
        unusualActivity: data.unusualActivity,
      };
      return {
        content: [
          `[VERIFIED CALCULATION | ${data.dataLabel}] Analyzed ${data.counts.total} transactions (MTN: ${data.counts.byProvider.MTN_MOMO}, Airtel: ${data.counts.byProvider.AIRTEL_MONEY}).`,
          `Deposits: ${data.deposits.formattedUgx} (${data.deposits.count} txns). Withdrawals: ${data.withdrawals.formattedUgx} (${data.withdrawals.count} txns).`,
          `Net Cash Movement: ${data.cashMovement.formattedNetCashMovementUgx}; Net E-Money Movement: ${data.emoneyMovement.formattedNetEmoneyMovementUgx}.`,
          `Flagged items: ${data.unusualActivity.length} unusual/uncertain items, ${data.possibleDuplicates.length} duplicate pair(s).`,
          `\n<!--DATA:${JSON.stringify(summary)}-->`,
        ].join(" "),
        toolCalls: [],
      };
    }

    if (agentRole === "reconciliation_specialist") {
      const summary = {
        dataLabel: data.dataLabel,
        operatingDate: data.operatingDate,
        status: data.status,
        accounts: data.accounts,
        unmatchedEmoneyRecords: data.unmatchedEmoneyRecords,
        unmatchedCashBookRecords: data.unmatchedCashBookRecords,
        possibleDuplicates: data.possibleDuplicates,
        reversalWarnings: data.reversalWarnings,
        uncertainRecords: data.uncertainRecords,
        explanations: data.explanations,
      };
      return {
        content: [
          `[VERIFIED CALCULATION | ${data.dataLabel}] Reconciliation status: ${data.status}.`,
          ...data.accounts.map((a) => `${a.account}: Opening ${a.formattedOpeningUgx}, Expected ${a.formattedExpectedClosingUgx}, Recorded ${a.formattedRecordedClosingUgx}, Diff ${a.formattedDifferenceUgx} (${a.status}).`),
          `Unmatched e-money: ${data.unmatchedEmoneyRecords.length}; Unmatched cash book: ${data.unmatchedCashBookRecords.length}; Reversals: ${data.reversalWarnings.length}; Uncertain: ${data.uncertainRecords.length}.`,
          `\n<!--DATA:${JSON.stringify(summary)}-->`,
        ].join(" "),
        toolCalls: [],
      };
    }

    if (agentRole === "business_intelligence") {
      const summary = {
        dataLabel: data.dataLabel,
        operatingDate: data.operatingDate,
        totalGrossVolumeUgx: data.totalGrossVolumeUgx,
        formattedTotalGrossVolumeUgx: data.formattedTotalGrossVolumeUgx,
        fees: data.fees,
        providerComparison: data.providerComparison,
        timeBands: data.timeBands,
        unusualActivity: data.unusualActivity,
        insights: data.insights,
        calculationBoundaryNote: data.calculationBoundaryNote,
      };
      return {
        content: [
          `[VERIFIED CALCULATION | ${data.dataLabel}] Gross volume: ${data.formattedTotalGrossVolumeUgx}. Net fees: ${data.fees.formattedNetFeeUgx} (Commissions ${data.fees.formattedCommissionsEarnedUgx} - Charges ${data.fees.formattedChargesPaidUgx}).`,
          `MTN MoMo: ${data.providerComparison.MTN_MOMO.count} txns (${data.providerComparison.MTN_MOMO.formattedGrossVolumeUgx}); Airtel Money: ${data.providerComparison.AIRTEL_MONEY.count} txns (${data.providerComparison.AIRTEL_MONEY.formattedGrossVolumeUgx}).`,
          ...data.insights,
          `\n<!--DATA:${JSON.stringify(summary)}-->`,
        ].join(" "),
        toolCalls: [],
      };
    }

    // operations_support
    return {
      content: [
        `[${data.dataLabel}] Operations guide retrieved (topic: ${data.topic}).`,
        data.overview?.summary || "",
        data.reconciliation ? `Key terms covered: ${data.reconciliation.terms.map((t) => t.term).join(", ")}.` : "",
        data.overview?.unsupportedCapabilities ? `Unsupported operations: ${data.overview.unsupportedCapabilities.join(" ")}` : "",
      ].filter(Boolean).join(" "),
      toolCalls: [],
    };
  }

  _extractSpecialistData(payload) {
    const text = typeof payload?.text === "string" ? payload.text : "";
    const match = text.match(/<!--DATA:([\s\S]*?)-->/);
    if (!match) return null;
    try {
      return JSON.parse(match[1]);
    } catch {
      return null;
    }
  }

  _stripEmbeddedJson(text) {
    return String(text || "").replace(/\s*<!--DATA:[\s\S]*?-->/g, "").trim();
  }

  _formatDailyReport(txnData, reconData, biData, opsReport) {
    const categoryLines = (txnData.categoryTotals || [])
      .map((c) => `| ${c.category} | ${c.count} | ${c.formattedUgx} | ${c.recordIds.join(", ") || "—"} |`)
      .join("\n");

    const accountLines = (reconData.accounts || [])
      .map((a) => `| ${a.account} | ${a.formattedOpeningUgx} | ${a.formattedNetMovementUgx} | ${a.formattedExpectedClosingUgx} | ${a.formattedRecordedClosingUgx} | ${a.formattedDifferenceUgx} | ${a.status} |`)
      .join("\n");

    const unmatchedLines = [
      ...(reconData.unmatchedEmoneyRecords || []).map((u) => `- **${u.id}** (${u.provider}, ${u.category}, ${u.formattedAmountUgx}, ${u.timeEat} EAT): ${u.reason}`),
      ...(reconData.unmatchedCashBookRecords || []).map((u) => `- **${u.cashBookId}** (${u.provider}, ${u.category}, ${u.formattedAmountUgx}, ${u.timeEat} EAT): ${u.note}`),
    ];

    const duplicateLines = (reconData.possibleDuplicates || []).map(
      (d) => `- **${d.pairIds.join(" & ")}** (${d.provider}, ${d.formattedAmountUgx}): ${d.reason}`,
    );

    const reversalLines = (reconData.reversalWarnings || []).map(
      (r) => `- **${r.id}** (${r.provider}, ${r.formattedAmountUgx}, ${r.timeEat} EAT): ${r.reason}`,
    );

    const uncertainLines = (reconData.uncertainRecords || []).map(
      (u) => `- **${u.id}** (${u.provider}, ${u.formattedAmountUgx}, ${u.timeEat} EAT): ${u.narration}`,
    );

    const unusualLines = (biData.unusualActivity || []).map(
      (u) => `- **${u.id}** (${u.provider}, ${u.category}, ${u.formattedAmountUgx}, ${u.timeEat} EAT): ${u.reasons.join("; ")}`,
    );

    const insightLines = (biData.insights || []).map((i) => `- ${i}`);

    const lines = [
      "# DAILY MOBILE MONEY REPORT",
      `**Operating Date:** ${txnData.operatingDate} · **Dataset:** ${txnData.dataLabel}`,
      "**Execution Mode:** Deterministic Demo Orchestrator (Real Open Agentic Web runtime delegation across `money_supervisor` → `transaction_intelligence`, `reconciliation_specialist`, `business_intelligence` — NOT a live LLM)",
      "",
      "## 1. Total Deposits `[VERIFIED CALCULATION]`",
      `- **Total Deposits:** **${txnData.deposits.formattedUgx}** across **${txnData.deposits.count}** transactions`,
      `- **Source Record IDs:** ${txnData.deposits.recordIds.join(", ")}`,
      "",
      "## 2. Total Withdrawals `[VERIFIED CALCULATION]`",
      `- **Total Withdrawals:** **${txnData.withdrawals.formattedUgx}** across **${txnData.withdrawals.count}** transactions`,
      `- **Source Record IDs:** ${txnData.withdrawals.recordIds.join(", ")}`,
      "",
      "## 3. Transaction Volume & Category Breakdown `[VERIFIED CALCULATION]`",
      `- **Total Transactions:** **${txnData.counts.total}** (MTN MoMo: ${txnData.counts.byProvider.MTN_MOMO}, Airtel Money: ${txnData.counts.byProvider.AIRTEL_MONEY})`,
      `- **Gross Transaction Value:** **${biData.formattedTotalGrossVolumeUgx}**`,
      `- **Gross Cash Movement:** In ${txnData.cashMovement.formattedCashInUgx} / Out ${txnData.cashMovement.formattedCashOutUgx} / Net **${txnData.cashMovement.formattedNetCashMovementUgx}**`,
      `- **Electronic Money Movement:** In ${txnData.emoneyMovement.formattedEmoneyInUgx} / Out ${txnData.emoneyMovement.formattedEmoneyOutUgx} / Net **${txnData.emoneyMovement.formattedNetEmoneyMovementUgx}**`,
      "",
      "| Category | Count | Total (UGX) | Source Record IDs |",
      "|---|---:|---:|---|",
      categoryLines,
      "",
      "## 4. Fees & Commissions `[VERIFIED CALCULATION]`",
      `- **Commissions Earned:** ${biData.fees.formattedCommissionsEarnedUgx}`,
      `- **Float Rebalancing Charges Paid:** ${biData.fees.formattedChargesPaidUgx}`,
      `- **Net Fee Income:** **${biData.fees.formattedNetFeeUgx}** (Source IDs: ${biData.fees.recordIds.join(", ")})`,
      "",
      "## 5. Reconciliation Status `[VERIFIED CALCULATION — ACTION REQUIRED]`",
      `- **Overall Ledger Status:** **${reconData.status}** (Account cannot be marked RECONCILED until discrepancies and review items are resolved.)`,
      "",
      "| Account | Opening | Net Movement | Expected Closing | Recorded Closing | Difference | Status |",
      "|---|---:|---:|---:|---:|---:|---|",
      accountLines,
      "",
      "## 6. Unmatched Records `[REQUIRES REVIEW]`",
      ...(unmatchedLines.length ? unmatchedLines : ["- None"]),
      "",
      "## 7. Possible Duplicates `[REQUIRES REVIEW]`",
      ...(duplicateLines.length ? duplicateLines : ["- None"]),
      "",
      "## 8. Reversal Warnings & Uncertain Records `[UNVERIFIED / HELD SEPARATELY]`",
      ...(reversalLines.length ? reversalLines : ["- No reversals"]),
      ...(uncertainLines.length ? ["", "**Uncertain (`UNKNOWN`) Records Excluded from Automated Totals:**", ...uncertainLines] : []),
      "",
      "## 9. Business Insights & Unusual Activity `[DETERMINISTIC SUMMARY]`",
      ...insightLines,
      "",
      "**Unusual Activity Flags:**",
      ...(unusualLines.length ? unusualLines : ["- None"]),
      "",
      "## 10. Evidence & Calculation Explanations",
      ...(reconData.explanations || []).map((e) => `- ${e}`),
      `- **Accounting Basis:** ${txnData.cashMovement.ruleSummary} ${txnData.emoneyMovement.ruleSummary}`,
      `- **Boundary Notice:** ${biData.calculationBoundaryNote}`,
    ];

    if (opsReport?.text) {
      lines.push("", "## Operational Support Note", this._stripEmbeddedJson(opsReport.text));
    }

    return lines.join("\n");
  }
}
