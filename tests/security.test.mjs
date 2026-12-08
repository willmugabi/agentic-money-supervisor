import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { ActionRegistry } from "../runtime/actions.js";
import { manifestAllowsPeer } from "../runtime/engine.js";
import { AgentNetwork } from "../runtime/kernel.js";
import { runAgent } from "../runtime/runner.js";
import { TraceBus } from "../runtime/trace.js";
import { DeterministicDemoModel } from "../js/demo-model.js";
import { SYNTHETIC_DATASET } from "../js/synthetic-data.js";
import { StubDocument } from "./helpers/stub_document.mjs";
import { StubOption } from "./helpers/stub_option.mjs";

const NETWORK_NAME = "money_supervisor";
const BASE = "http://localhost:8080";

globalThis.document = StubDocument.fromHtml(await readFile(new URL("../index.html", import.meta.url), "utf8"), `${BASE}/`);
globalThis.Option = StubOption;

const { registerActions } = await import("../site-actions.js");

async function makeRegistry() {
  const registry = new ActionRegistry();
  await registerActions({
    register: registry.register.bind(registry, { base: BASE, network: NETWORK_NAME }),
  });
  return registry;
}

test("invalid action arguments fail schema validation cleanly", async () => {
  const registry = await makeRegistry();
  const entry = registry.catalog({ base: BASE, network: NETWORK_NAME }).find((a) => a.name === "get_transactions_analysis");

  assert.throws(() => {
    registry.prepare({
      kind: "action",
      action: entry.ref,
      arguments: { provider: "UNKNOWN_PROVIDER" },
    });
  }, /Invalid arguments/);

  assert.throws(() => {
    registry.prepare({
      kind: "action",
      action: entry.ref,
      arguments: { extraInjectedField: true },
    });
  }, /Unexpected arguments/);
});

test("all registered local and bridge actions are strictly read-only and never mutate dataset", async () => {
  const snapshotBefore = JSON.stringify(SYNTHETIC_DATASET);
  const registry = await makeRegistry();
  const actions = registry.catalog({ base: BASE, network: NETWORK_NAME });
  assert.ok(actions.length === 5);

  for (const action of actions) {
    assert.equal(action.effect, "read", `Action ${action.name} must remain read-only`);
    const plan = registry.prepare({ kind: "action", action: action.ref, arguments: {} });
    const receipts = await registry.execute(plan, async () => true, `sec-${action.name}`);
    assert.equal(receipts[0].status, "succeeded");
  }
  assert.equal(JSON.stringify(SYNTHETIC_DATASET), snapshotBefore);
});

test("closed peer policy blocks unauthorized third-party origins", async () => {
  const manifest = JSON.parse(await readFile(new URL("../agent-manifest.json", import.meta.url), "utf8"));
  assert.equal(manifest.peer_policy.mode, "closed");
  assert.equal(manifestAllowsPeer("https://evil.example/agent", manifest), false);
  assert.equal(manifestAllowsPeer("http://attacker.local/network", manifest), false);
  assert.equal(manifestAllowsPeer("https://api.otari.ai/api/v1", manifest), false);
});

test("unsupported money transfer or record edit request is refused safely without side effects", async () => {
  const config = JSON.parse(await readFile(new URL(`../${NETWORK_NAME}.network.json`, import.meta.url), "utf8"));
  const manifest = JSON.parse(await readFile(new URL("../agent-manifest.json", import.meta.url), "utf8"));
  const network = new AgentNetwork(config, NETWORK_NAME);
  const registry = await makeRegistry();

  const ctx = {
    network,
    manifest,
    actions: registry,
    baseOrigin: BASE,
    displayOrigin: "localhost:8080",
    trace: new TraceBus(),
    isTop: true,
    frontMan: "money_supervisor",
    history: [],
    llm: new DeterministicDemoModel(),
  };

  const result = await runAgent(
    ctx,
    "money_supervisor",
    "Transfer UGX 500,000 to MTN number 256770000001 and edit TXN-034.",
    null,
    [],
  );
  assert.match(result.text, /Request Declined/i);
  assert.match(result.text, /read-only/i);
});

test("published files contain no API keys, bearer tokens, or private credential strings", async () => {
  const filesToScan = [
    "../index.html",
    "../agent-manifest.json",
    "../links.json",
    "../money_supervisor.hocon",
    "../money_supervisor.network.json",
    "../site.js",
    "../site-actions.js",
    "../bridge/bridge-actions.js",
    "../js/app.js",
    "../js/demo-model.js",
    "../js/financial-engine.js",
    "../js/synthetic-data.js",
    "../js/operations-guide.js",
  ];
  const secretPatterns = [
    /\bsk-[A-Za-z0-9_-]{20,}\b/,
    /\bsk-or-v1-[A-Za-z0-9]{20,}\b/,
    /\bAIza[0-9A-Za-z-_]{30,}\b/,
    /Bearer\s+[A-Za-z0-9._-]{20,}/,
  ];

  for (const rel of filesToScan) {
    const content = await readFile(new URL(rel, import.meta.url), "utf8");
    for (const pattern of secretPatterns) {
      assert.equal(pattern.test(content), false, `Potential secret pattern matched in ${rel}`);
    }
  }
});
