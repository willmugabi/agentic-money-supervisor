import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";
import { ActionRegistry } from "../runtime/actions.js";
import { AgentNetwork } from "../runtime/kernel.js";
import { TraceBus } from "../runtime/trace.js";
import { StubDocument } from "./helpers/stub_document.mjs";
import { StubElement } from "./helpers/stub_element.mjs";
import { StubOption } from "./helpers/stub_option.mjs";

const NETWORK_NAME = "money_supervisor";
const BASE = "http://localhost:8080";

const WORKSPACE_IDS = [
  "root",
  "assistant-status",
  "agent-app",
  "demo-prompt-input",
  "run-demo-report-btn",
  "run-demo-custom-btn",
  "demo-preset-txn-btn",
  "demo-preset-recon-btn",
  "demo-preset-ops-btn",
  "demo-preset-refusal-btn",
  "demo-report-meta",
  "demo-report-output",
  "trace-timeline",
  "trace-summary",
  "trace-clear-btn",
  "trace-export-btn",
  "trace-export-status",
];

globalThis.document = new StubDocument(new Set(WORKSPACE_IDS), new Set(), `${BASE}/`);
globalThis.Option = StubOption;

const { App } = await import("../js/app.js");
const { registerActions } = await import("../site-actions.js");
const { AssistantMount } = await import("../site.js");

test("React production bundle assets exist and index.html mounts #root", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  assert.match(html, /id="root"/);
  assert.match(html, /\.\/dist\/app\.bundle\.js/);
  assert.match(html, /\.\/dist\/app\.bundle\.css/);
  await access(new URL("../dist/app.bundle.js", import.meta.url));
  await access(new URL("../dist/app.bundle.css", import.meta.url));
});

test("App store switches views, updates filters, and routes inspectRecordById cleanly", () => {
  const events = [];
  const unsub = App.page.subscribe((snapshot) => events.push(snapshot.activeView));
  const views = ["overview", "dashboard", "workspace", "transactions", "reconciliation", "network"];
  for (const view of views) {
    App.page.switchView(view, false);
    assert.equal(App.page.getUiSnapshot().activeView, view);
  }
  assert.equal(events.length, views.length);

  App.page.setDashboardProvider("MTN_MOMO");
  assert.equal(App.page.getUiSnapshot().dashboardProvider, "MTN_MOMO");

  App.page.setTransactionFilters({ flaggedOnly: true });
  assert.equal(App.page.getUiSnapshot().txnFilters.flaggedOnly, true);

  App.page.inspectRecordById("TXN-034");
  const snap = App.page.getUiSnapshot();
  assert.equal(snap.activeView, "transactions");
  assert.equal(snap.selectedRecordId, "TXN-034");
  assert.equal(snap.txnFilters.flaggedOnly, false);

  App.page.inspectRecordById("CASH-ONLY-01");
  assert.equal(App.page.getUiSnapshot().activeView, "reconciliation");
  unsub();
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

  // Ensure stub input has default text and wire demo runner
  document.getElementById("demo-prompt-input").value =
    "Prepare my daily mobile money business report and identify any reconciliation discrepancies.";
  AssistantMount.wireTracePanel(trace);
  AssistantMount.wireDemoRunner(fakeEngine, trace);

  const runBtn = document.getElementById("run-demo-report-btn");
  runBtn.dispatch("click");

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

  const clearBtn = document.getElementById("trace-clear-btn");
  clearBtn.dispatch("click");
  assert.equal(document.getElementById("trace-summary").textContent, "Trace cleared.");
  assert.equal(document.getElementById("trace-timeline").children.length, 0);
});
