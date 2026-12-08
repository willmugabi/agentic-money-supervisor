import React, { useState } from "react";
import {
  TrendingUp,
  Users,
  ShieldCheck,
  FileSearch,
  Scale,
  Network,
  ClipboardCheck,
  Cpu,
  CheckCircle2,
  ArrowRight,
} from "lucide-react";

export function LandingView({ onNavigate, onRunAudit }) {
  const [auditScope, setAuditScope] = useState("ALL");
  const [auditQuery, setAuditQuery] = useState(
    "Prepare my daily mobile money business report and identify any reconciliation discrepancies.",
  );

  const handleQuickAudit = (event) => {
    event.preventDefault();
    const scopedPrompt = auditScope === "ALL"
      ? auditQuery
      : `${auditQuery} Focus on ${auditScope === "MTN_MOMO" ? "MTN MoMo" : "Airtel Money"}.`;
    onRunAudit(scopedPrompt);
  };

  return (
    <div id="panel-overview" className="landing-shell">
      {/* Dark Navy Editorial Hero (Prosperum-inspired) */}
      <section className="landing-hero-wrap">
        <svg
          className="landing-hero-bg"
          viewBox="0 0 1200 500"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <pattern id="grid" width="48" height="48" patternUnits="userSpaceOnUse">
              <path d="M 48 0 L 0 0 0 48" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="0.6" />
            </pattern>
          </defs>
          <rect width="1200" height="500" fill="url(#grid)" />
          <path
            d="M0 390 L140 390 L140 280 L210 280 L210 340 L290 340 L290 210 L365 210 L365 390 L470 390 L470 250 L540 250 L540 310 L630 310 L630 185 L710 185 L710 390 L820 390 L820 260 L910 260 L910 390 L1030 390 L1030 225 L1120 225 L1120 390 L1200 390"
            fill="none"
            stroke="rgba(184,145,73,0.45)"
            strokeWidth="1.5"
          />
        </svg>

        <div className="landing-container">
          <header className="landing-nav">
            <button type="button" className="landing-brand" onClick={() => onNavigate("overview")}>
              <span className="brand-crest">AM</span>
              <span className="landing-brand-name">Agentic Money Supervisor</span>
            </button>

            <nav className="landing-links" aria-label="Landing navigation">
              <button type="button" className="landing-link active" onClick={() => onNavigate("overview")}>Home</button>
              <button type="button" className="landing-link" onClick={() => onNavigate("dashboard")}>Dashboard</button>
              <button type="button" className="landing-link" onClick={() => onNavigate("workspace")}>Workspace</button>
              <button type="button" className="landing-link" onClick={() => onNavigate("transactions")}>Transactions</button>
              <button type="button" className="landing-link" onClick={() => onNavigate("reconciliation")}>Reconciliation</button>
              <button type="button" className="landing-link" onClick={() => onNavigate("network")}>Agent Network</button>
            </nav>

            <button type="button" id="cta-open-workspace" className="btn-gold" onClick={() => onNavigate("workspace")}>
              Launch Workspace
            </button>
          </header>

          <div className="landing-hero-grid">
            <div>
              <h1 className="landing-hero-title">
                Achieve Mobile Money
                <br />
                Clarity &amp; Control
              </h1>
              <p className="landing-hero-sub">
                Evidence-based daily supervision and cash-to-float reconciliation for Ugandan MTN MoMo
                and Airtel Money operations, executed in your browser via Open Agentic Web MVP 0.3.
              </p>
              <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                <button type="button" id="cta-open-dashboard" className="btn-gold" onClick={() => onNavigate("dashboard")}>
                  Open Financial Dashboard
                </button>
                <button
                  type="button"
                  id="cta-open-network"
                  className="btn-outline-light"
                  style={{ background: "transparent", color: "#ffffff", borderColor: "rgba(255,255,255,0.34)" }}
                  onClick={() => onNavigate("network")}
                >
                  Inspect Open Network
                </button>
              </div>
            </div>

            <div className="hero-tiles" aria-label="Core architecture highlights">
              <div className="hero-tile">
                <TrendingUp size={28} strokeWidth={1.7} />
                <span>Integer UGX Engine</span>
              </div>
              <div className="hero-tile gold-tile">
                <Users size={28} strokeWidth={1.7} />
                <span>5-Agent Delegation</span>
              </div>
              <div className="hero-tile">
                <ShieldCheck size={28} strokeWidth={1.7} />
                <span>Read-Only &amp; BYOK</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Overlapping 3 Pillar Cards */}
      <div className="landing-container">
        <section className="pillar-overlap" aria-label="Supervision pillars">
          <article className="pillar-card">
            <div className="pillar-head">
              <div className="pillar-icon">
                <FileSearch size={20} />
              </div>
              <div>
                <h3>Transaction Intelligence</h3>
                <p>Classifies deposits, withdrawals, fees, airtime, bundles, merchant tills, and uncertain SMS logs.</p>
              </div>
            </div>
            <div>
              <button type="button" className="btn-outline-light" onClick={() => onNavigate("transactions")}>
                Discover More
              </button>
            </div>
          </article>

          <article className="pillar-card">
            <div className="pillar-head">
              <div className="pillar-icon gold">
                <Scale size={20} />
              </div>
              <div>
                <h3>Cash &amp; Float Reconciliation</h3>
                <p>Verifies counter cash against MTN and Airtel e-money floats, isolating shortages and duplicates.</p>
              </div>
            </div>
            <div>
              <button type="button" className="btn-outline-light" onClick={() => onNavigate("reconciliation")}>
                Discover More
              </button>
            </div>
          </article>

          <article className="pillar-card">
            <div className="pillar-head">
              <div className="pillar-icon">
                <Network size={20} />
              </div>
              <div>
                <h3>Open Agentic Network</h3>
                <p>Publishes a portable Neuro SAN HOCON graph with closed peer policy and observable execution.</p>
              </div>
            </div>
            <div>
              <button type="button" className="btn-outline-light" onClick={() => onNavigate("network")}>
                Discover More
              </button>
            </div>
          </article>
        </section>

        {/* Our Supervision Capabilities (3 Editorial Solution Cards) */}
        <section className="landing-section">
          <h2 className="section-serif-title">Our Supervision Capabilities</h2>
          <div className="solutions-grid">
            <article className="solution-card">
              <div className="solution-media">
                <svg viewBox="0 0 400 165" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
                  <rect width="400" height="165" fill="#dfe5ee" />
                  <rect x="28" y="24" width="210" height="122" rx="8" fill="#ffffff" stroke="#cbd5e1" />
                  <rect x="44" y="42" width="178" height="24" rx="4" fill="#111e33" />
                  <text x="196" y="59" textAnchor="end" fill="#e4be74" fontSize="12" fontWeight="700" fontFamily="monospace">UGX 3,850,000</text>
                  <rect x="44" y="78" width="52" height="22" rx="4" fill="#e2e8f0" />
                  <rect x="106" y="78" width="52" height="22" rx="4" fill="#e2e8f0" />
                  <rect x="168" y="78" width="54" height="22" rx="4" fill="#b89149" />
                  <rect x="44" y="108" width="52" height="22" rx="4" fill="#e2e8f0" />
                  <rect x="106" y="108" width="52" height="22" rx="4" fill="#e2e8f0" />
                  <rect x="168" y="108" width="54" height="22" rx="4" fill="#0b3b24" />
                  <rect x="260" y="34" width="114" height="104" rx="8" fill="#f8fafc" stroke="#cbd5e1" />
                  <line x1="276" y1="60" x2="354" y2="60" stroke="#94a3b8" strokeWidth="4" strokeLinecap="round" />
                  <line x1="276" y1="80" x2="340" y2="80" stroke="#cbd5e1" strokeWidth="4" strokeLinecap="round" />
                  <line x1="276" y1="100" x2="350" y2="100" stroke="#cbd5e1" strokeWidth="4" strokeLinecap="round" />
                </svg>
                <div className="solution-badge">
                  <ClipboardCheck size={20} />
                </div>
              </div>
              <div className="solution-body">
                <div>
                  <h3>Deterministic Ledger Audit</h3>
                  <p>Safe-integer UGX calculations tie every deposit, withdrawal, and commission directly to its source record ID.</p>
                </div>
                <div>
                  <button type="button" className="btn-gold" onClick={() => onNavigate("dashboard")}>
                    Open Dashboard
                  </button>
                </div>
              </div>
            </article>

            <article className="solution-card">
              <div className="solution-media">
                <svg viewBox="0 0 400 165" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
                  <rect width="400" height="165" fill="#132238" />
                  <path d="M24 130 L96 98 L162 112 L236 62 L308 78 L376 34" fill="none" stroke="#b89149" strokeWidth="3" />
                  <path d="M24 142 L96 122 L162 128 L236 96 L308 104 L376 74" fill="none" stroke="#4ade80" strokeWidth="2.5" strokeDasharray="5 4" />
                  <circle cx="96" cy="98" r="5" fill="#ffffff" />
                  <circle cx="236" cy="62" r="5" fill="#e4be74" />
                  <circle cx="376" cy="34" r="5" fill="#ffffff" />
                </svg>
                <div className="solution-badge gold">
                  <Cpu size={20} />
                </div>
              </div>
              <div className="solution-body">
                <div>
                  <h3>Multi-Agent Delegation</h3>
                  <p>The Money Supervisor front agent invokes specialist agents for transactions, reconciliation, business KPIs, and support.</p>
                </div>
                <div>
                  <button type="button" className="btn-gold" onClick={() => onNavigate("workspace")}>
                    Open Workspace
                  </button>
                </div>
              </div>
            </article>

            <article className="solution-card">
              <div className="solution-media">
                <svg viewBox="0 0 400 165" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
                  <rect width="400" height="165" fill="#e8eceb" />
                  <rect x="42" y="34" width="316" height="100" rx="10" fill="#ffffff" stroke="#cbd5e1" />
                  <rect x="64" y="54" width="110" height="14" rx="4" fill="#0b3b24" />
                  <rect x="64" y="80" width="272" height="10" rx="4" fill="#e2e8f0" />
                  <rect x="64" y="102" width="180" height="10" rx="4" fill="#fde68a" />
                  <circle cx="318" cy="61" r="14" fill="#dcfce7" />
                </svg>
                <div className="solution-badge">
                  <ShieldCheck size={20} />
                </div>
              </div>
              <div className="solution-body">
                <div>
                  <h3>Discrepancy &amp; Risk Control</h3>
                  <p>Reversals, off-hours activity, duplicate taps, and unmatched counter cash entries remain flagged until verified.</p>
                </div>
                <div>
                  <button type="button" className="btn-gold" onClick={() => onNavigate("reconciliation")}>
                    Review Discrepancies
                  </button>
                </div>
              </div>
            </article>
          </div>
        </section>

        {/* How Supervision Works + Dark Interactive Audit Panel */}
        <section className="workflow-split">
          <div>
            <h2 className="section-serif-title" style={{ marginBottom: 10 }}>How We Work</h2>
            <p style={{ color: "var(--ink-600)", fontSize: 13.5, maxWidth: 540, margin: 0 }}>
              Every report separates deterministic accounting from narrative explanations and highlights
              synthetic demonstration boundaries clearly.
            </p>

            <div className="workflow-steps">
              <div className="workflow-step">
                <div className="workflow-circle">
                  <FileSearch size={22} />
                </div>
                <h4>1. Read-Only Ingestion</h4>
                <p>40 synthetic MTN MoMo &amp; Airtel records and counter cash logs load safely with zero mutation paths.</p>
              </div>

              <div className="workflow-step">
                <div className="workflow-circle gold">
                  <Network size={22} />
                </div>
                <h4>2. Specialist Delegation</h4>
                <p>Front agent dispatches structured requests through the Open Agentic Web browser runtime.</p>
              </div>

              <div className="workflow-step">
                <div className="workflow-circle">
                  <CheckCircle2 size={22} />
                </div>
                <h4>3. Traceable Sign-Off</h4>
                <p>Every UGX figure links directly to source record IDs and live execution spans.</p>
              </div>
            </div>
          </div>

          <form className="audit-cta-panel" onSubmit={handleQuickAudit}>
            <h3>Run Your Daily Supervision Audit</h3>
            <p>
              Trigger genuine multi-agent delegation across all specialist agents using the built-in
              Deterministic Demo Mode (no API key needed).
            </p>
            <div className="audit-form-grid">
              <label className="sr-only" htmlFor="landing-audit-scope">Provider Scope</label>
              <select
                id="landing-audit-scope"
                className="audit-field"
                value={auditScope}
                onChange={(e) => setAuditScope(e.target.value)}
              >
                <option value="ALL">All Providers (MTN MoMo + Airtel Money)</option>
                <option value="MTN_MOMO">MTN Mobile Money Only</option>
                <option value="AIRTEL_MONEY">Airtel Money Only</option>
              </select>

              <label className="sr-only" htmlFor="landing-audit-query">Supervision Request</label>
              <input
                id="landing-audit-query"
                className="audit-field"
                type="text"
                value={auditQuery}
                onChange={(e) => setAuditQuery(e.target.value)}
              />

              <button type="submit" className="btn-gold" style={{ justifyContent: "center" }}>
                Execute in Agent Workspace <ArrowRight size={15} />
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
