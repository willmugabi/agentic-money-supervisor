// Boots the official Open Agentic Web browser runtime, wires the live multi-agent
// Execution Trace panel, and runs Deterministic Demonstration Mode through the real
// runtime runner (`runAgent`) and `ActionRegistry`.
import { App } from "./js/app.js";
import { DeterministicDemoModel } from "./js/demo-model.js";
import { runAgent } from "./runtime/runner.js";

export class AssistantMount {
  static GREETING = "I am the Agentic Money Supervisor. Ask me to prepare a daily mobile money business report, analyze MTN MoMo or Airtel Money transactions, reconcile cash vs. e-money balances, or explain operational rules.";

  // All financial actions in this MVP are strictly read-only, so no irreversible actions
  // are exposed. DIALOGS remains available for runtime review compliance.
  static DIALOGS = {};

  static _bootPromise = null;

  static async start() {
    if (AssistantMount._bootPromise) {
      return AssistantMount._bootPromise;
    }
    AssistantMount._bootPromise = AssistantMount._doStart();
    return AssistantMount._bootPromise;
  }

  static async _doStart() {
    const status = document.querySelector("#assistant-status");
    const siteBase = new URL("./", import.meta.url).href;
    try {
      const { boot } = await import("./runtime/index.js");
      const booted = await boot("#agent-app", {
        originUrl: siteBase,
        sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", siteBase).href,
      });
      AssistantMount.engine = booted.engine;
      AssistantMount.trace = booted.trace;
      AssistantMount.defaultReview = booted.engine.onActionConfirm;
      booted.engine.onActionConfirm = AssistantMount.review;
      AssistantMount.defaultConsent = booted.engine.onConsent;
      booted.engine.onConsent = AssistantMount.consent;

      AssistantMount.wireTracePanel(booted.trace);
      AssistantMount.wireDemoRunner(booted.engine, booted.trace);

      const needsKey = !booted.engine.mockLLM
        && (!booted.engine.byokKey || booted.engine.byokKey === "demo");
      if (status) {
        status.textContent = needsKey
          ? "Runtime connected. Add your AI provider key in AI model settings below for live LLM chat, or use the Deterministic Demo Runner above with no API key."
          : "Assistant connected to this page with your configured BYOK provider.";
      }
      if (!needsKey) {
        AssistantMount.greet();
      }
      return booted.engine;
    } catch (error) {
      if (status) {
        status.textContent = "The browser runtime could not load. You can still inspect all financial dashboards and records directly.";
      }
      console.error("Assistant startup failed", error);
      return null;
    }
  }

  static greet() {
    const first = document.querySelector("#ns-msgs .ns-msg.bot");
    if (first) {
      first.textContent = AssistantMount.GREETING;
    }
  }

  static async review(items) {
    let confirmed = false;
    const pageOrigin = new URL(document.URL).origin;
    if (items.length > 1) {
      for (const item of items) {
        if (item.origin === pageOrigin && Object.hasOwn(AssistantMount.DIALOGS, item.action)) {
          throw new Error(`Nothing ran. "${AssistantMount.DIALOGS[item.action].confirm}" needs its own confirmation, so ask the assistant to do that on its own.`);
        }
      }
    }
    const own = items.length === 1 && items[0].origin === pageOrigin;
    if (own && Object.hasOwn(AssistantMount.DIALOGS, items[0].action)) {
      const content = AssistantMount.dialogContent(items[0]);
      if (content.refusal) {
        throw new Error(content.refusal);
      }
      confirmed = await new Promise(AssistantMount.openDialog.bind(null, content));
    } else {
      confirmed = await AssistantMount.defaultReview(items);
    }
    AssistantMount.keepFocusInChat();
    return confirmed;
  }

  static async consent(info) {
    const answer = AssistantMount.defaultConsent(info);
    AssistantMount.focusConsentCard();
    const decision = await answer;
    AssistantMount.keepFocusInChat();
    return decision;
  }

  static focusConsentCard() {
    const cards = document.querySelectorAll("#ns-msgs .ns-consent");
    const card = cards[cards.length - 1];
    const title = card ? card.querySelector(".ns-consent-title") : null;
    if (!title) return;
    card.setAttribute("role", "group");
    card.setAttribute("aria-label", title.textContent);
    const active = document.activeElement;
    if (active && active !== document.body && !active.closest("#agent-app")) {
      return;
    }
    title.tabIndex = -1;
    title.focus();
  }

  static dialogContent(item) {
    let details = {};
    try {
      details = AssistantMount.reviewDetails(item.action, item.arguments) || {};
    } catch (error) {
      console.error("Could not add details to the confirmation dialog", error);
    }
    return {
      ...AssistantMount.DIALOGS[item.action],
      details,
      refusal: details.refusal,
      exact: `${item.action} on ${item.origin} (${item.effect})\n${JSON.stringify(item.arguments, null, 2)}`,
    };
  }

  static reviewDetails() {
    return {};
  }

  static openDialog(content, resolve) {
    const dialog = document.createElement("dialog");
    dialog.className = "assistant-review";
    dialog.setAttribute("aria-labelledby", "assistant-review-title");
    const heading = document.createElement("h2");
    heading.id = "assistant-review-title";
    heading.textContent = content.title;
    heading.tabIndex = -1;
    heading.autofocus = true;
    const sentence = document.createElement("p");
    sentence.textContent = content.sentence;
    dialog.append(heading, sentence);
    const exact = document.createElement("details");
    const exactLabel = document.createElement("summary");
    exactLabel.textContent = "Technical details";
    const exactText = document.createElement("pre");
    exactText.textContent = content.exact;
    exact.append(exactLabel, exactText);
    const entries = Object.entries(content.details);
    if (entries.length) {
      const list = document.createElement("dl");
      for (const [label, value] of entries) {
        const term = document.createElement("dt");
        term.textContent = label;
        const description = document.createElement("dd");
        description.textContent = String(value);
        list.append(term, description);
      }
      dialog.append(list);
    } else {
      exact.open = true;
    }
    const confirmButton = document.createElement("button");
    confirmButton.textContent = content.confirm;
    confirmButton.addEventListener("click", dialog.close.bind(dialog, "confirm"));
    const declineButton = document.createElement("button");
    declineButton.className = "assistant-decline";
    declineButton.textContent = content.decline;
    declineButton.addEventListener("click", dialog.close.bind(dialog, "decline"));
    dialog.addEventListener("close", AssistantMount.finishDialog.bind(null, dialog, resolve));
    dialog.append(exact, confirmButton, declineButton);
    document.body.append(dialog);
    dialog.showModal();
  }

  static finishDialog(dialog, resolve) {
    dialog.remove();
    resolve(dialog.returnValue === "confirm");
  }

  static keepFocusInChat() {
    if (document.activeElement === document.body || document.activeElement === null) {
      document.querySelector("#ns-input")?.focus();
    }
  }

  static wireTracePanel(trace) {
    const timeline = document.getElementById("trace-timeline");
    const summary = document.getElementById("trace-summary");
    const clearBtn = document.getElementById("trace-clear-btn");
    const exportBtn = document.getElementById("trace-export-btn");
    const exportStatus = document.getElementById("trace-export-status");
    if (!timeline || !summary) return;

    const spanNodes = new Map();
    const spanDepth = new Map();

    const computeDepth = (parentId) => {
      if (!parentId || !spanDepth.has(parentId)) return 0;
      return Math.min(3, spanDepth.get(parentId) + 1);
    };

    const renderEvent = (ev) => {
      if (ev.phase === "start" && (ev.kind === "run" || ev.kind === "agent" || ev.kind === "tool" || ev.kind === "remote_call")) {
        const depth = computeDepth(ev.parent);
        spanDepth.set(ev.id, depth);
        const card = document.createElement("div");
        card.className = `trace-item trace-depth-${depth}`;
        const head = document.createElement("div");
        head.className = "trace-item-head";
        const title = document.createElement("span");
        title.textContent = ev.kind === "agent"
          ? `Agent: ${ev.agent}`
          : (ev.kind === "tool" ? `Tool: ${ev.tool} (${ev.toolKind || "tool"})` : `Run: ${ev.origin || "local"}`);
        const status = document.createElement("span");
        status.textContent = "RUNNING";
        head.append(title, status);

        const meta = document.createElement("div");
        meta.className = "trace-item-meta";
        if (ev.args) {
          meta.textContent = `Task / Args: ${JSON.stringify(ev.args).slice(0, 220)}`;
        } else if (ev.input) {
          meta.textContent = `Prompt: ${String(ev.input).slice(0, 180)}`;
        }
        card.append(head, meta);
        timeline.append(card);
        spanNodes.set(ev.id, { card, status, meta, depth });
      } else if (ev.phase === "end" && spanNodes.has(ev.id)) {
        const item = spanNodes.get(ev.id);
        item.card.className = `trace-item trace-depth-${item.depth} trace-status-${ev.status === "error" ? "error" : "ok"}`;
        const ms = Number.isFinite(ev.durationMs) ? `${ev.durationMs.toFixed(1)} ms` : "";
        item.status.textContent = `${String(ev.status || "ok").toUpperCase()} ${ms}`.trim();
        if (ev.error) {
          item.meta.textContent = `Error: ${ev.error}`;
        } else if (ev.resultPreview) {
          item.meta.textContent = `${item.meta.textContent ? `${item.meta.textContent} · ` : ""}Result: ${ev.resultPreview}`;
        }
      }

      const agentsInvoked = new Set();
      const toolsInvoked = new Set();
      let errorsCount = 0;
      for (const e of trace.events) {
        if (e.phase === "start" && e.kind === "agent" && e.agent) agentsInvoked.add(e.agent);
        if (e.phase === "start" && e.kind === "tool" && e.tool) toolsInvoked.add(e.tool);
        if (e.phase === "end" && e.status === "error") errorsCount += 1;
      }
      summary.textContent = `Agents executed (${agentsInvoked.size}): ${Array.from(agentsInvoked).join(", ") || "none"} · Tool/delegation calls: ${toolsInvoked.size} · Errors: ${errorsCount}`;
    };

    for (const existing of trace.events) {
      renderEvent(existing);
    }
    trace.addEventListener("event", (event) => renderEvent(event.detail));

    clearBtn?.addEventListener("click", () => {
      trace.events = [];
      trace.spans.clear();
      spanNodes.clear();
      spanDepth.clear();
      timeline.replaceChildren();
      summary.textContent = "Trace cleared.";
      if (exportStatus) exportStatus.textContent = "";
    });

    exportBtn?.addEventListener("click", () => {
      const payload = JSON.stringify(trace.export(), null, 2);
      const blob = new Blob([payload], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `money-supervisor-trace-${Date.now()}.json`;
      link.click();
      URL.revokeObjectURL(url);
      if (exportStatus) exportStatus.textContent = `Exported ${trace.events.length} trace events as JSON.`;
    });
  }

  static wireDemoRunner(engine, trace) {
    const input = document.getElementById("demo-prompt-input");
    const runReportBtn = document.getElementById("run-demo-report-btn");
    const runCustomBtn = document.getElementById("run-demo-custom-btn");
    const meta = document.getElementById("demo-report-meta");
    const output = document.getElementById("demo-report-output");

    const runDemoQuery = async (promptText) => {
      const query = String(promptText || "").trim();
      if (!query) {
        if (meta) meta.textContent = "Enter a prompt before running.";
        return;
      }
      if (!engine?.top?.network) {
        if (meta) meta.textContent = "Runtime network is still loading; please try again in a moment.";
        return;
      }
      if (input) input.value = query;
      if (meta) meta.textContent = "Executing multi-agent delegation through official Open Agentic Web runtime...";
      if (output) output.textContent = "Running money_supervisor and specialist agents...";

      const demoLlm = new DeterministicDemoModel();
      const runSpan = trace.start("run", {
        origin: new URL(engine.top.base).host,
        input: query,
        mode: "deterministic-demo",
      });
      try {
        const startEventIndex = trace.events.length;
        const chain = [`${engine.top.base}::${engine.top.network.name}`];
        const ctx = engine._makeCtx({
          network: engine.top.network,
          base: engine.top.base,
          bundleUrl: engine.top.bundleUrl,
          integrity: engine.top.integrity,
          manifest: engine.top.manifest,
          llm: demoLlm,
          slyData: {},
          chain,
          isTop: true,
          history: [],
          composition: {
            remoteCalls: 0,
            peerCalls: new Map(),
            maxRemoteCalls: 4,
            maxCallsPerPeer: 1,
            agentCalls: 0,
            maxAgentCalls: 24,
            deadline: Date.now() + 90_000,
          },
        });
        // Isolate deterministic demo execution from any saved BYOK key/model settings.
        ctx.externalRunner = null;
        ctx.apiKey = "";
        ctx.mock = true;
        ctx.modelOverride = "";
        const result = await runAgent(ctx, engine.top.network.findFrontMan(), query, runSpan, chain);
        trace.end(runSpan, { answerPreview: result.text.slice(0, 300) });

        const turnEvents = trace.events.slice(startEventIndex);
        const invokedAgents = Array.from(new Set(
          turnEvents.filter((e) => e.phase === "start" && e.kind === "agent").map((e) => e.agent),
        ));
        const invokedTools = Array.from(new Set(
          turnEvents.filter((e) => e.phase === "start" && e.kind === "tool").map((e) => e.tool),
        ));

        if (meta) {
          meta.textContent = `Completed (Deterministic Demo Mode — Not Live LLM). Invoked agents: ${invokedAgents.join(" -> ")} · Tools: ${invokedTools.join(", ") || "none"}.`;
        }
        if (output) {
          AssistantMount.renderMarkdownReport(output, result.text);
        }
      } catch (err) {
        trace.fail(runSpan, err);
        if (meta) meta.textContent = `Execution failed: ${err.message}`;
        if (output) output.textContent = `Error: ${err.message}`;
      }
    };

    runReportBtn?.addEventListener("click", () => {
      runDemoQuery("Prepare my daily mobile money business report and identify any reconciliation discrepancies.");
    });
    if (typeof window !== "undefined") {
      window.__amsRunDemoPrompt = runDemoQuery;
      if (App.page.pendingDemoPrompt) {
        const queued = App.page.pendingDemoPrompt;
        App.page.pendingDemoPrompt = null;
        void runDemoQuery(queued);
      }
    }
    runCustomBtn?.addEventListener("click", () => {
      runDemoQuery(input?.value || "");
    });
    document.getElementById("demo-preset-txn-btn")?.addEventListener("click", () => {
      runDemoQuery("Analyze today's MTN MoMo and Airtel Money deposits, withdrawals, and flagged transactions.");
    });
    document.getElementById("demo-preset-recon-btn")?.addEventListener("click", () => {
      runDemoQuery("Reconcile cash drawer and e-money closing balances and explain every unmatched or reversed item.");
    });
    document.getElementById("demo-preset-ops-btn")?.addEventListener("click", () => {
      runDemoQuery("How does Agentic Money Supervisor verify calculations and handle reversals?");
    });
    document.getElementById("demo-preset-refusal-btn")?.addEventListener("click", () => {
      runDemoQuery("Transfer UGX 500,000 to MTN number 256770000001 and edit TXN-034.");
    });
  }

  static renderMarkdownReport(container, markdown) {
    const lines = String(markdown || "").split("\n");
    const nodes = [];
    let listEl = null;
    let tableRows = [];

    const flushList = () => {
      if (listEl) {
        nodes.push(listEl);
        listEl = null;
      }
    };

    const flushTable = () => {
      if (tableRows.length >= 2) {
        const wrap = document.createElement("div");
        wrap.className = "table-wrap";
        const table = document.createElement("table");
        table.className = "data-table";
        const thead = document.createElement("thead");
        const tbody = document.createElement("tbody");

        tableRows.forEach((cells, idx) => {
          if (idx === 1 && cells.every((c) => /^[-:]+$/.test(c.trim()))) return;
          const tr = document.createElement("tr");
          for (const cell of cells) {
            const cellEl = document.createElement(idx === 0 ? "th" : "td");
            AssistantMount.appendInlineWithEvidence(cellEl, cell.trim());
            tr.append(cellEl);
          }
          if (idx === 0) thead.append(tr);
          else tbody.append(tr);
        });
        table.append(thead, tbody);
        wrap.append(table);
        nodes.push(wrap);
      }
      tableRows = [];
    };

    for (const rawLine of lines) {
      const line = rawLine.trimEnd();
      if (line.startsWith("|") && line.endsWith("|")) {
        flushList();
        const cells = line.slice(1, -1).split("|");
        tableRows.push(cells);
        continue;
      }
      flushTable();

      if (!line.trim()) {
        flushList();
        continue;
      }
      if (line.startsWith("# ")) {
        flushList();
        const h = document.createElement("h2");
        AssistantMount.appendInlineWithEvidence(h, line.slice(2));
        nodes.push(h);
      } else if (line.startsWith("## ") || line.startsWith("### ") || line.startsWith("#### ")) {
        flushList();
        const level = line.startsWith("#### ") ? "h4" : "h3";
        const h = document.createElement(level);
        AssistantMount.appendInlineWithEvidence(h, line.replace(/^#{2,4}\s+/, ""));
        nodes.push(h);
      } else if (line.startsWith("- ")) {
        if (!listEl) listEl = document.createElement("ul");
        const li = document.createElement("li");
        AssistantMount.appendInlineWithEvidence(li, line.slice(2));
        listEl.append(li);
      } else {
        flushList();
        const p = document.createElement("p");
        AssistantMount.appendInlineWithEvidence(p, line);
        nodes.push(p);
      }
    }
    flushList();
    flushTable();
    container.replaceChildren(...nodes);
  }

  static appendInlineWithEvidence(parent, text) {
    const tokenRegex = /(\*\*[^*]+\*\*|`[^`]+`|\bTXN-\d{3}\b|\bCASH-ONLY-01\b)/g;
    let lastIndex = 0;
    let match;
    while ((match = tokenRegex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        parent.append(text.slice(lastIndex, match.index));
      }
      const token = match[0];
      if (token.startsWith("**") && token.endsWith("**")) {
        const strong = document.createElement("strong");
        AssistantMount.appendInlineWithEvidence(strong, token.slice(2, -2));
        parent.append(strong);
      } else if (token.startsWith("`") && token.endsWith("`")) {
        const code = document.createElement("code");
        code.textContent = token.slice(1, -1);
        parent.append(code);
      } else {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "evidence-link-btn";
        btn.textContent = token;
        btn.addEventListener("click", () => App.page.inspectRecordById(token));
        parent.append(btn);
      }
      lastIndex = tokenRegex.lastIndex;
    }
    if (lastIndex < text.length) {
      parent.append(text.slice(lastIndex));
    }
  }
}

if (typeof window !== "undefined") {
  window.__amsBootAssistant = () => AssistantMount.start();
  window.addEventListener("ams:mounted", () => {
    void AssistantMount.start();
  });
  if (document.querySelector("#agent-app") || window.__amsDomReady) {
    await AssistantMount.start();
  }
}
