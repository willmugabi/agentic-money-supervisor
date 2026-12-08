import React from "react";

export function ReconciliationView({ report, onInspectTxn }) {
  return (
    <section id="panel-reconciliation" aria-labelledby="reconciliation-heading">
      <div className="white-panel">
        <span
          id="recon-status-badge"
          className={`status-tag ${report.status === "RECONCILED" ? "green" : "red"}`}
        >
          {report.status}
        </span>
        <h3 id="reconciliation-heading" style={{ marginTop: 8 }}>
          Cash Drawer &amp; Electronic-Money Float Reconciliation
        </h3>
        <p className="card-header-sub">
          Opening balances + verified deterministic movements vs. recorded end-of-day counts. Reversals and UNKNOWN items are held separately.
        </p>
      </div>

      <article className="white-panel" style={{ overflowX: "auto" }}>
        <h3>Balance Verification Matrix (UGX)</h3>
        <table className="data-table" style={{ marginTop: 10 }}>
          <thead>
            <tr>
              <th>Account</th>
              <th className="num">Opening</th>
              <th className="num">Net Movement</th>
              <th className="num">Expected Closing</th>
              <th className="num">Recorded Closing</th>
              <th className="num">Difference</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {report.accounts.map((acct) => {
              const tag = acct.status === "MATCHED" ? "green" : acct.status === "SURPLUS" ? "amber" : "red";
              return (
                <tr key={acct.account}>
                  <td style={{ fontWeight: 600 }}>{acct.account}</td>
                  <td className="num">{acct.formattedOpeningUgx}</td>
                  <td className="num">{acct.formattedNetMovementUgx}</td>
                  <td className="num">{acct.formattedExpectedClosingUgx}</td>
                  <td className="num">{acct.formattedRecordedClosingUgx}</td>
                  <td className="num" style={{ fontWeight: 700 }}>{acct.formattedDifferenceUgx}</td>
                  <td><span className={`status-tag ${tag}`}>{acct.status}</span></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </article>

      <div className="grid-2">
        <article className="white-panel">
          <h3>Unmatched Records (Cash Book vs. E-Money)</h3>
          <ul style={{ paddingLeft: 18, display: "grid", gap: 10, fontSize: 13 }}>
            {report.unmatchedEmoneyRecords.map((item) => (
              <li key={item.id}>
                <button type="button" className="evidence-link-btn" onClick={() => onInspectTxn(item.id)}>
                  {item.id}
                </button>{" "}
                ({item.provider}, {item.category}, {item.formattedAmountUgx} at {item.timeEat}): {item.reason}
              </li>
            ))}
            {report.unmatchedCashBookRecords.map((item) => (
              <li key={item.cashBookId}>
                <strong>{item.cashBookId}</strong> ({item.provider}, {item.category}, {item.formattedAmountUgx} at {item.timeEat}): {item.note}
              </li>
            ))}
          </ul>
        </article>

        <article className="white-panel">
          <h3>Possible Duplicates, Reversals &amp; Uncertain Items</h3>
          <ul style={{ paddingLeft: 18, display: "grid", gap: 10, fontSize: 13 }}>
            {report.possibleDuplicates.map((dup) => (
              <li key={dup.pairIds.join("-")}>
                <strong>Possible Duplicate {dup.pairIds.join(" & ")}:</strong> {dup.reason}
              </li>
            ))}
            {report.reversalWarnings.map((rev) => (
              <li key={rev.id}>
                <button type="button" className="evidence-link-btn" onClick={() => onInspectTxn(rev.id)}>
                  {rev.id}
                </button>{" "}
                ({rev.provider}, {rev.formattedAmountUgx}): {rev.reason}
              </li>
            ))}
            {report.uncertainRecords.map((unc) => (
              <li key={unc.id}>
                <button type="button" className="evidence-link-btn" onClick={() => onInspectTxn(unc.id)}>
                  {unc.id}
                </button>{" "}
                ({unc.provider}, {unc.formattedAmountUgx}): {unc.narration}
              </li>
            ))}
          </ul>
        </article>
      </div>

      <article className="white-panel">
        <h3>Deterministic Reconciliation Explanations</h3>
        <ul style={{ paddingLeft: 18, display: "grid", gap: 8, fontSize: 13 }}>
          {report.explanations.map((exp, idx) => (
            <li key={idx}>{exp}</li>
          ))}
        </ul>
      </article>
    </section>
  );
}
