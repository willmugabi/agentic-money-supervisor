import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { ActionRegistry } from "../runtime/actions.js";
import { AgentNetwork } from "../runtime/kernel.js";
import { TraceBus } from "../runtime/trace.js";
import { StubDocument } from "./helpers/stub_document.mjs";
import { StubElement } from "./helpers/stub_element.mjs";
import { StubOption } from "./helpers/stub_option.mjs";

const NETWORK_NAME = "money_supervisor";
const BASE = "http://localhost:8080";

globalThis.document = StubDocument.fromHtml(await readFile(new URL("../index.html", import.meta.url), "utf8"), `${BASE}/`);
globalThis.Option = StubOption;

const { App } = await import("../js/app.js");
const { registerActions } = await import("../site-actions.js");
const { AssistantMount } = await import("../site.js");

test("navigation switches cleanly between all 6 application views", () => {
  const views = ["overview", "workspace", "dashboard", "transactions", "reconciliation", "network"];
  for (const view of views) {
    App.page.switchView(view, false);
    for (const other of views) {
      const panel = document.getElementById(`panel-${other}`);
      assert.equal(panel.hidden, other !== view, `Panel ${other} hidden state mismatch on view ${view}`);
    }
  }
});

test("dashboard, transactions, reconciliation, and network panels populate real DOM content", () => {
  const kpis = document.getElementById("dashboard-kpis");
  assert.equal(kpis.children.length, 4);

  const txnBody = document.getElementById("txn-table-body");
  assert.equal(txnBody.children.length, 40);

  const reconBadge = document.getElementById("recon-status-badge");
  assert.equal(reconBadge.textContent, "DISCREPANCY_DETECTED");

  const networkGrid = document.getElementById("network-agents-grid");
  assert.equal(networkGrid.children.length, 5);
});

test("transaction filtering and inspectRecordById update ledger and evidence inspector", () => {
  const flaggedCheckbox = document.getElementById("txn-filter-flagged");
  flaggedCheckbox.checked = true;
  flaggedCheckbox.dispatch("change");
  const txnBody = document.getElementById("txn-table-body");
  assert.ok(txnBody.children.length < 40 && txnBody.children.length >= 5);

  App.page.inspectRecordById("TXN-034");
  assert.equal(document.getElementById("panel-transactions").hidden, false);
  assert.equal(txnBody.children.length, 40);
  const evidenceText = JSON.stringify(document.getElementById("txn-evidence-detail").children);
  assert.match(evidenceText, /TXN-034/);
  assert.match(evidenceText, /450,000/);
});

test("demo runner and trace panel execute real runtime delegation and render clickable report evidence", async () => {
  const config = JSON.parse(await readFile(new URL(`../${NETWORK_NAME}.network.json`, import.meta.url), "utf8"));
  const manifest = JSON.parse(await readFile(new URL("../agent-manifest.json", import.meta.url), "utf8"));
  const network = new AgentNetwork(config, NETWORK_NAME);
  const registry = new ActionRegistry();
  await registerActions({
    register: registry.register.bind(registry, { base: BASE, network: NETWORK_NAME }),
  });

  const trace = new TraceBus();
  const fakeEngine = {
    top: { network, manifest, base: BASE, bundleUrl: null, integrity: null },
    actions: registry,
    trace,
    _makeCtx: ({ network: net, base, manifest: man, llm, slyData, chain, composition }) => ({
      network: net,
      manifest: man,
      actions: registry,
      baseOrigin: base,
      displayOrigin: new URL(base).host,
      trace,
      isTop: true,
      frontMan: net.findFrontMan(),
      history: [],
      llm,
      slyData,
      chain,
      composition,
    }),
  };

  AssistantMount.wireTracePanel(trace);
  AssistantMount.wireDemoRunner(fakeEngine, trace);

  const runBtn = document.getElementById("run-demo-report-btn");
  runBtn.dispatch("click");

  // Wait for async demo execution microtasks to settle
  await new Promise((r) => setTimeout(r, 80));

  const meta = document.getElementById("demo-report-meta").textContent;
  assert.match(meta, /money_supervisor/);
  assert.match(meta, /transaction_intelligence/);
  assert.match(meta, /reconciliation_specialist/);
  assert.match(meta, /business_intelligence/);

  const traceSummary = document.getElementById("trace-summary").textContent;
  assert.match(traceSummary, /Agents executed \(4\)/);
  assert.match(traceSummary, /Errors: 0/);

  const reportOut = document.getElementById("demo-report-output");
  assert.ok(reportOut.children.length > 5);
  const serialized = JSON.stringify(reportOut.children);
  assert.match(serialized, /DAILY MOBILE MONEY REPORT/);
  assert.match(serialized, /UGX 3,850,000/);
  assert.match(serialized, /TXN-034/);

  // Test error/clear state on trace panel
  const clearBtn = document.getElementById("trace-clear-btn");
  clearBtn.dispatch("click");
  assert.equal(document.getElementById("trace-summary").textContent, "Trace cleared.");
  assert.equal(document.getElementById("trace-timeline").children.length, 0);
});
