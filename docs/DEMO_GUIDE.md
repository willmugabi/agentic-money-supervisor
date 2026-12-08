# End-to-End Demonstration Guide

## Quick Start (Local)

1. Ensure Node.js 22+ is installed (`node -v`).
2. Start the local Open Agentic Web compliant static server:
   ```powershell
   npm run serve
   ```
3. Open `http://127.0.0.1:8080/` in a modern web browser.

## Required End-to-End Demonstration Flow

1. On the **Overview** screen, click **Open Agent Workspace & Run Demo** (or click **Agent Workspace** in the top navigation).
2. Notice the pre-filled query in **Multi-Agent Supervision Runner**:
   > `Prepare my daily mobile money business report and identify any reconciliation discrepancies.`
3. Click **Run End-to-End Daily Report Demo**.
4. Observe the **Live Multi-Agent Execution Trace** panel on the right:
   - `Agent: money_supervisor` starts and dispatches three specialist delegation calls:
     - `Tool: transaction_intelligence (agent)` → `Agent: transaction_intelligence` → `Tool: website_get_transactions_analysis (website)`
     - `Tool: reconciliation_specialist (agent)` → `Agent: reconciliation_specialist` → `Tool: website_get_reconciliation_report (website)`
     - `Tool: business_intelligence (agent)` → `Agent: business_intelligence` → `Tool: website_get_business_summary (website)`
5. Inspect the rendered **DAILY MOBILE MONEY REPORT** showing exact verified UGX calculations:
   - **Total Deposits:** `UGX 3,850,000` (10 transactions)
   - **Total Withdrawals:** `UGX 5,970,000` (9 transactions)
   - **Transaction Volume:** `40` records (`UGX 12,146,000` gross value)
   - **Net Fee Income:** `UGX 77,000` (`UGX 81,500` commissions earned minus `UGX 4,500` float rebalancing charges)
   - **Reconciliation Status:** `DISCREPANCY_DETECTED`
     - Cash Drawer: Expected `UGX 8,160,000` vs. Recorded `UGX 8,730,000` (Diff `+UGX 570,000` surplus vs. e-money ledger)
     - MTN MoMo E-Float: Expected `UGX 13,532,500` vs. Recorded `UGX 13,532,500` (Diff `UGX 0`)
     - Airtel Money E-Float: Expected `UGX 8,384,500` vs. Recorded `UGX 8,264,500` (Diff `-UGX 120,000` shortage)
   - **Unmatched Records:** `TXN-034` (`UGX 450,000` MTN withdrawal missing from cash book) and `CASH-ONLY-01` (`UGX 120,000` counter cash deposit missing from Airtel e-money log)
   - **Possible Duplicates:** `TXN-019` & `TXN-020` (`UGX 250,000` MTN deposit to `25677***841`, 75s apart)
   - **Reversal Warnings:** `TXN-036` (`UGX 180,000`) & `TXN-037` (`UGX 95,000`)
   - **Unusual / Uncertain Records:** `TXN-028` (`UGX 2,800,000` high-value), `TXN-039` (`22:47 EAT` off-hours), `TXN-038` & `TXN-040` (`UNKNOWN`)
6. Click any `TXN-xxx` evidence pill inside the report to jump directly to **Transaction Intelligence** and inspect its source SMS narration and accounting metadata.
7. Optionally click **Test Security Boundary (Transfer/Edit)** to verify safe refusal of unsupported mutations, or enter your own Otari / OpenRouter API key in **⚙ AI model settings** to test live LLM inference.
