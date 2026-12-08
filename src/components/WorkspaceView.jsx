import React from "react";

export function WorkspaceView({ hidden }) {
  return (
    <section id="panel-workspace" hidden={hidden} aria-labelledby="assistant-heading">
      <div className="workspace-two-col">
        <div>
          {/* Deterministic Multi-Agent Demonstration Runner */}
          <article className="white-panel">
            <div className="card-header-row">
              <div>
                <span className="status-tag amber">Deterministic Demo Mode · No API Key Required</span>
                <h3 style={{ marginTop: 8 }}>Multi-Agent Supervision Runner</h3>
                <p className="card-header-sub">
                  Executes real multi-agent delegation through <code>runtime/runner.js</code> and <code>ActionRegistry</code> using a local deterministic orchestrator.
                </p>
              </div>
              <button id="run-demo-report-btn" type="button" className="btn-gold">
                Run End-to-End Daily Report Demo
              </button>
            </div>

            <div className="preset-strip" role="group" aria-label="Sample supervision prompts">
              <button id="demo-preset-txn-btn" type="button" className="btn-outline-light">
                Analyze MTN &amp; Airtel Transactions
              </button>
              <button id="demo-preset-recon-btn" type="button" className="btn-outline-light">
                Inspect Reconciliation Discrepancies
              </button>
              <button id="demo-preset-ops-btn" type="button" className="btn-outline-light">
                Explain Reversal &amp; Terms
              </button>
              <button id="demo-preset-refusal-btn" type="button" className="btn-outline-light">
                Test Security Boundary (Transfer/Edit)
              </button>
            </div>

            <div className="demo-input-bar">
              <label htmlFor="demo-prompt-input" className="sr-only">Supervision query</label>
              <input
                id="demo-prompt-input"
                type="text"
                className="input-clean"
                defaultValue="Prepare my daily mobile money business report and identify any reconciliation discrepancies."
                placeholder="Ask the Money Supervisor agent network..."
              />
              <button id="run-demo-custom-btn" type="button" className="btn-gold" style={{ background: "#0b3b24", borderColor: "#0b3b24" }}>
                Execute Prompt
              </button>
            </div>

            <div id="demo-report-meta" className="demo-meta-line" aria-live="polite">
              Ready. Click &ldquo;Run End-to-End Daily Report Demo&rdquo; to execute real 5-agent runtime delegation.
            </div>
            <div id="demo-report-output" className="demo-report-box" aria-live="polite" />
          </article>

          {/* Official Open Agentic Web Browser Runtime Mount */}
          <section id="assistant" className="white-panel assistant" aria-labelledby="assistant-heading">
            <span className="status-tag navy">Official Browser Runtime · BYOK LLM Mode</span>
            <h3 id="assistant-heading" style={{ marginTop: 8 }}>Ask Agentic Money Supervisor (Live BYOK Chat)</h3>
            <p className="card-header-sub">
              Your messages and synthetic page data go only to the LLM provider you configure in AI model settings below. All financial tools are strictly read-only.
            </p>
            <p id="assistant-status" role="status">
              Connecting the assistant… If this message stays, the assistant could not load. You can still use the dashboards and Deterministic Demo Runner.
            </p>
            <div id="agent-app">
              <div data-ns-slot="header" />
              <div className="assistant-panels">
                <div data-ns-slot="chat" />
                <div data-ns-slot="agents" />
              </div>
              <div data-ns-slot="settings" />
            </div>
          </section>
        </div>

        {/* Live Observable Execution Trace */}
        <aside className="white-panel trace-panel" aria-labelledby="trace-heading">
          <div className="card-header-row">
            <div>
              <h3 id="trace-heading">Live Multi-Agent Execution Trace</h3>
              <p id="trace-summary" className="card-header-sub">
                No spans recorded yet. Run the demo or send a chat message.
              </p>
            </div>
            <div style={{ display: "flex", gap: 6 }}>
              <button id="trace-clear-btn" type="button" className="btn-outline-light">Clear</button>
              <button id="trace-export-btn" type="button" className="btn-outline-light">Export JSON</button>
            </div>
          </div>
          <p id="trace-export-status" className="card-header-sub" aria-live="polite" />
          <div id="trace-timeline" className="trace-timeline" />
        </aside>
      </div>
    </section>
  );
}
