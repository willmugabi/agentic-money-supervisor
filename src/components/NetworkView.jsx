import React, { useState } from "react";
import { OperationsGuide } from "../../js/operations-guide.js";

export function NetworkView() {
  const [artifactText, setArtifactText] = useState(
    "Click a button above to fetch and inspect the live published JSON artifact.",
  );
  const guide = OperationsGuide.getGuide("agent_network").content;

  const loadArtifact = async (url) => {
    setArtifactText(`Loading ${url}...`);
    try {
      const res = await fetch(url, { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setArtifactText(await res.text());
    } catch (error) {
      setArtifactText(`Could not load ${url}: ${error.message}`);
    }
  };

  return (
    <section id="panel-network" aria-labelledby="network-heading">
      <div className="white-panel">
        <span className="status-tag navy">Open Agentic Web · MVP Profile 0.3</span>
        <h3 id="network-heading" style={{ marginTop: 8 }}>
          Published Agent Network &amp; Interoperability Artifacts
        </h3>
        <p className="card-header-sub">
          Declarative Neuro SAN HOCON/JSON network executed in the browser with <code>peer_policy.mode: &quot;closed&quot;</code> and strictly read-only financial tools.
        </p>
      </div>

      <div id="network-agents-grid" className="grid-2" style={{ marginBottom: 16 }}>
        {guide.agents.map((agent) => (
          <article key={agent.name} className="white-panel" style={{ marginBottom: 0 }}>
            <span className={`status-tag ${agent.delegatesTo ? "amber" : "green"}`}>
              {agent.delegatesTo ? "Front Agent" : "Specialist Agent"}
            </span>
            <h3 style={{ marginTop: 8 }}>{agent.name}</h3>
            <p style={{ margin: "6px 0", fontSize: 13.5 }}>{agent.role}</p>
            <p className="card-header-sub">
              {agent.delegatesTo
                ? `Delegates to: ${agent.delegatesTo.join(", ")}`
                : `Primary tool: ${agent.tool}`}
            </p>
          </article>
        ))}
      </div>

      <div className="grid-2">
        <article className="white-panel">
          <h3>Public Discovery &amp; Network Artifacts</h3>
          <ul style={{ paddingLeft: 18, display: "grid", gap: 8, fontSize: 13 }}>
            <li><a href="./agent-manifest.json" target="_blank" rel="noopener noreferrer">agent-manifest.json</a> — Site manifest, router settings, peer policy &amp; tools</li>
            <li><a href="./money_supervisor.network.json" target="_blank" rel="noopener noreferrer">money_supervisor.network.json</a> — Resolved 5-agent graph</li>
            <li><a href="./money_supervisor.hocon" target="_blank" rel="noopener noreferrer">money_supervisor.hocon</a> — Canonical HOCON source</li>
            <li><a href="./links.json" target="_blank" rel="noopener noreferrer">links.json</a> — Peer-network link bindings</li>
            <li><a href="./.well-known/nsdeploy.json" target="_blank" rel="noopener noreferrer">.well-known/nsdeploy.json</a> — Linking discovery metadata</li>
            <li><a href="./agent-mcp.json" target="_blank" rel="noopener noreferrer">agent-mcp.json</a> — Static bundle MCP metadata</li>
            <li><a href="./bridge/action-bridge.html" target="_blank" rel="noopener noreferrer">bridge/action-bridge.html</a> — Cross-site read-only bridge</li>
          </ul>
        </article>

        <article className="white-panel">
          <h3>Live Artifact Inspector</h3>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
            <button id="inspect-manifest-btn" type="button" className="btn-outline-light" onClick={() => loadArtifact("./agent-manifest.json")}>
              Load agent-manifest.json
            </button>
            <button id="inspect-network-btn" type="button" className="btn-outline-light" onClick={() => loadArtifact("./money_supervisor.network.json")}>
              Load money_supervisor.network.json
            </button>
            <button id="inspect-links-btn" type="button" className="btn-outline-light" onClick={() => loadArtifact("./links.json")}>
              Load links.json
            </button>
          </div>
          <pre id="artifact-preview" className="code-preview">{artifactText}</pre>
        </article>
      </div>
    </section>
  );
}
