# Open Agentic Web Conformance Report

**Target Specification:** [Worldwide Agentic Web MVP Specification — MVP Profile 0.3](https://github.com/cognizant-ai-labs/agentic-web/blob/main/docs/worldwide_agentic_web_mvp_spec.md)

## Artifact & Behavior Conformance Matrix

| Requirement (MVP Profile 0.3) | Status | Implementation & Verification |
|---|---|---|
| Portable Neuro SAN HOCON & resolved JSON network | Verified | `money_supervisor.hocon` compiled to `money_supervisor.network.json` via official `build_network.mjs`; passes `validateNetwork()` and `build_network.mjs --check` with 0 errors and 0 warnings. |
| Site manifest (`agent-manifest.json`) & `links.json` | Verified | Validated by `build_network.mjs --check`, `check_partner.mjs`, and `tests/agentified.test.mjs`. |
| Unmodified reference browser runtime (`runtime/`) | Verified | Copied verbatim from `cognizant-ai-labs/agentic-web/skills/agentify-website/runtime`; boots via `boot("#agent-app")` in `site.js`. |
| Genuine multi-agent delegation in JS | Verified | `money_supervisor` delegates via `runtime/runner.js` (`runAgent`) to `transaction_intelligence`, `reconciliation_specialist`, `business_intelligence`, and `operations_support`; verified by `TraceBus` spans. |
| Grounded capabilities (`website_*` tools & action bridge) | Verified | 5 read-only local actions in `site-actions.js` and 5 read-only shared bridge actions in `bridge/bridge-actions.js`; verified by `check_partner.mjs` against `serve_site.mjs`. |
| Pluggable inference & visitor BYOK | Verified in config & code; live external key call not run (no paid key configured) | `agent-manifest.json` configures `llm_router` (`https://api.otari.ai/api/v1`) and `direct_byok: true`; UI exposes `⚙ AI model settings` and local Deterministic Demo Mode. |
| Closed peer policy & consent gates | Verified | `peer_policy.mode: "closed"`, `manifestAllowsPeer` tested in `tests/security.test.mjs`, consent card focus tested in `tests/agentified.test.mjs`. |
| CORS & Sandbox Worker CSP headers | Verified locally | Verified over HTTP via `serve_site.mjs` (`Access-Control-Allow-Origin: *` on public files, strict CSP on `/runtime/sandbox-worker.js`); `_headers` and `vercel.json` provided for static HTTPS hosting. |
| Interactive Chrome browser E2E check | Verified | Headless Chromium CDP test against `http://127.0.0.1:8080/` confirmed `#agent-app` runtime boot, 4-agent delegation (`11` trace spans, `0` errors), rendered 10-part `DAILY MOBILE MONEY REPORT`, clickable `TXN-034` evidence routing, Dashboard charts, Reconciliation matrix, and live manifest inspection (`ERRORS_COUNT: 0`). |
