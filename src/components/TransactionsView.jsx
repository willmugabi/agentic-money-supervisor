import React from "react";
import { FinancialEngine } from "../../js/financial-engine.js";

const CATEGORIES = [
  "ALL",
  "CASH_DEPOSIT",
  "CASH_WITHDRAWAL",
  "FEE",
  "AIRTIME",
  "BUNDLE",
  "MERCHANT",
  "BILL_PAYMENT",
  "REVERSAL",
  "BALANCE_NOTICE",
  "UNKNOWN",
];

export function TransactionsView({
  dataset,
  filters,
  selectedRecordId,
  onFilterChange,
  onSelectRecord,
}) {
  const records = FinancialEngine.filterTransactions(dataset.transactions, filters);
  const selected = dataset.transactions.find((t) => t.id === selectedRecordId) || records[0] || null;

  return (
    <section id="panel-transactions" aria-labelledby="transactions-heading">
      <div className="white-panel">
        <div className="card-header-row" style={{ flexWrap: "wrap" }}>
          <div>
            <span className="status-tag amber">{dataset.dataLabel}</span>
            <h3 id="transactions-heading" style={{ marginTop: 6 }}>
              Transaction Intelligence &amp; Evidence Ledger
            </h3>
            <p className="card-header-sub">
              Showing {records.length} of {dataset.transactions.length} synthetic records ({dataset.operatingDate}).
            </p>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
            <select
              id="txn-filter-provider"
              className="select-clean"
              aria-label="Filter by provider"
              value={filters.provider}
              onChange={(e) => onFilterChange({ provider: e.target.value })}
            >
              <option value="ALL">All Providers</option>
              <option value="MTN_MOMO">MTN_MOMO</option>
              <option value="AIRTEL_MONEY">AIRTEL_MONEY</option>
            </select>

            <select
              id="txn-filter-category"
              className="select-clean"
              aria-label="Filter by category"
              value={filters.category}
              onChange={(e) => onFilterChange({ category: e.target.value })}
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c === "ALL" ? "All Categories" : c}</option>
              ))}
            </select>

            <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12.5 }}>
              <input
                id="txn-filter-flagged"
                type="checkbox"
                checked={filters.flaggedOnly}
                onChange={(e) => onFilterChange({ flaggedOnly: e.target.checked })}
              />
              Flagged / Unmatched / Uncertain only
            </label>

            <input
              id="txn-filter-search"
              type="search"
              className="input-clean"
              placeholder="Search TXN ID, ref, narration..."
              value={filters.search}
              onChange={(e) => onFilterChange({ search: e.target.value })}
            />
          </div>
        </div>
      </div>

      <div className="txn-split">
        <article className="white-panel" style={{ overflowX: "auto" }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Time (EAT)</th>
                <th>Provider</th>
                <th>Category</th>
                <th className="num">Amount (UGX)</th>
                <th>Status</th>
                <th>Cash Book</th>
              </tr>
            </thead>
            <tbody id="txn-table-body">
              {records.map((txn) => {
                const statusClass = txn.classificationStatus === "VERIFIED"
                  ? "green"
                  : txn.classificationStatus === "REVERSAL_REVIEW" ? "amber" : "red";
                return (
                  <tr
                    key={txn.id}
                    className={`clickable ${selected?.id === txn.id ? "selected" : ""}`}
                    onClick={() => onSelectRecord(txn.id)}
                  >
                    <td style={{ fontWeight: 700 }}>{txn.id}</td>
                    <td>{txn.timeEat}</td>
                    <td>{txn.provider}</td>
                    <td><code>{txn.category}</code></td>
                    <td className="num" style={{ fontWeight: 600 }}>{FinancialEngine.formatUgx(txn.amountUgx)}</td>
                    <td><span className={`status-tag ${statusClass}`}>{txn.classificationStatus}</span></td>
                    <td>
                      {txn.cashBookMatched
                        ? <span className="status-tag navy">{txn.cashBookId || "MATCHED"}</span>
                        : <span className="status-tag red">UNMATCHED</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </article>

        <aside className="white-panel" style={{ position: "sticky", top: 18 }} aria-labelledby="evidence-heading">
          <h3 id="evidence-heading">Record Evidence Inspector</h3>
          {!selected ? (
            <p className="card-header-sub">No transaction matches the current filters.</p>
          ) : (
            <dl id="txn-evidence-detail" className="evidence-dl" style={{ marginTop: 12 }}>
              <dt>Record ID</dt><dd><strong>{selected.id}</strong></dd>
              <dt>Dataset</dt><dd>{dataset.dataLabel}</dd>
              <dt>Timestamp</dt><dd>{selected.timestamp}</dd>
              <dt>Provider</dt><dd>{selected.provider}</dd>
              <dt>Category</dt><dd><code>{selected.category}</code></dd>
              <dt>Amount</dt><dd><strong>{FinancialEngine.formatUgx(selected.amountUgx)}</strong></dd>
              <dt>Channel</dt><dd>{selected.settlementChannel}</dd>
              <dt>Counterparty</dt><dd>{selected.counterparty}</dd>
              <dt>Reference</dt><dd>{selected.reference}</dd>
              <dt>Cash Book</dt>
              <dd>{selected.cashBookMatched ? `Matched (${selected.cashBookId})` : "UNMATCHED (missing counter entry)"}</dd>
              <dt>Status</dt><dd>{selected.classificationStatus}</dd>
              <dt>Narration</dt><dd>{selected.narration}</dd>
            </dl>
          )}
        </aside>
      </div>
    </section>
  );
}
