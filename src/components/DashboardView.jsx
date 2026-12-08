import React, { useState } from "react";
import {
  Wallet,
  ArrowDownLeft,
  ArrowUpRight,
  Coins,
} from "lucide-react";
import { FinancialEngine } from "../../js/financial-engine.js";

function buildPieSlices(items) {
  const total = items.reduce((sum, item) => sum + item.value, 0) || 1;
  let angle = -90;
  return items.map((item) => {
    const sweep = (item.value / total) * 360;
    const startRad = (angle * Math.PI) / 180;
    const endRad = ((angle + sweep) * Math.PI) / 180;
    const r = 82;
    const cx = 100;
    const cy = 100;
    const x1 = cx + r * Math.cos(startRad);
    const y1 = cy + r * Math.sin(startRad);
    const x2 = cx + r * Math.cos(endRad);
    const y2 = cy + r * Math.sin(endRad);
    const largeArc = sweep > 180 ? 1 : 0;
    const d = `M ${cx} ${cy} L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`;
    angle += sweep;
    return {
      ...item,
      pct: Math.round((item.value * 100) / total),
      d,
    };
  });
}

export function DashboardView({ summary, provider, onProviderChange, onNavigate }) {
  const [hoveredSlice, setHoveredSlice] = useState(null);
  const [hoveredBar, setHoveredBar] = useState(null);

  const catMap = new Map(summary.categoryTotals.map((c) => [c.category, c]));
  const withdrawalsVal = catMap.get("CASH_WITHDRAWAL")?.totalUgx || 0;
  const depositsVal = catMap.get("CASH_DEPOSIT")?.totalUgx || 0;
  const merchantBillsVal =
    (catMap.get("MERCHANT")?.totalUgx || 0) + (catMap.get("BILL_PAYMENT")?.totalUgx || 0);
  const otherServicesVal =
    (catMap.get("AIRTIME")?.totalUgx || 0) +
    (catMap.get("BUNDLE")?.totalUgx || 0) +
    (catMap.get("FEE")?.totalUgx || 0);

  const pieSlices = buildPieSlices([
    { label: "Cash Withdrawals", value: withdrawalsVal, color: "#0b3b24", pill: "up", tag: `${catMap.get("CASH_WITHDRAWAL")?.count || 0} txns` },
    { label: "Cash Deposits", value: depositsVal, color: "#15803d", pill: "up", tag: `${catMap.get("CASH_DEPOSIT")?.count || 0} txns` },
    { label: "Merchant & Bills", value: merchantBillsVal, color: "#16a34a", pill: "up", tag: "Cash settled" },
    { label: "Airtime, Bundles & Fees", value: otherServicesVal, color: "#86efac", pill: "warn", tag: "Ops & fees" },
  ]);

  // Grouped bars matching Customer Habbits aesthetic (cash inflow vs e-money/cash outflow across bands)
  const barCategories = [
    {
      label: "Deposits",
      inflow: depositsVal,
      outflow: 0,
    },
    {
      label: "Withdrawals",
      inflow: 0,
      outflow: withdrawalsVal,
    },
    {
      label: "Merchant",
      inflow: catMap.get("MERCHANT")?.totalUgx || 0,
      outflow: catMap.get("MERCHANT")?.totalUgx || 0,
    },
    {
      label: "Bills",
      inflow: catMap.get("BILL_PAYMENT")?.totalUgx || 0,
      outflow: catMap.get("BILL_PAYMENT")?.totalUgx || 0,
    },
    {
      label: "Bundles",
      inflow: catMap.get("BUNDLE")?.totalUgx || 0,
      outflow: catMap.get("BUNDLE")?.totalUgx || 0,
    },
    {
      label: "Airtime",
      inflow: catMap.get("AIRTIME")?.totalUgx || 0,
      outflow: catMap.get("AIRTIME")?.totalUgx || 0,
    },
  ];
  const maxBar = Math.max(1000000, ...barCategories.flatMap((b) => [b.inflow, b.outflow]));

  const mtnVol = summary.providerComparison.MTN_MOMO.grossVolumeUgx;
  const airtelVol = summary.providerComparison.AIRTEL_MONEY.grossVolumeUgx;
  const totalVol = Math.max(1, mtnVol + airtelVol);
  const mtnPct = Math.round((mtnVol * 100) / totalVol);
  const airtelPct = Math.max(0, 100 - mtnPct);
  const verifiedPct = Math.round((summary.counts.byStatus.VERIFIED * 100) / Math.max(1, summary.counts.total));
  const reviewPct = 100 - verifiedPct;

  return (
    <section id="panel-dashboard" aria-labelledby="dashboard-heading">
      {/* Top 2x2 KPI Grid + Right Product-Statistic Style Card */}
      <div className="dash-top-grid">
        <div id="dashboard-kpis" className="kpi-2x2">
          {/* Featured Dark Forest KPI Card */}
          <article className="dash-kpi-card featured">
            <div className="dash-kpi-top">
              <div className="dash-kpi-icon">
                <Wallet size={18} />
              </div>
              <span className="delta-pill up">{summary.counts.total} Txns</span>
            </div>
            <div>
              <div className="dash-kpi-label">Gross Transaction Volume</div>
              <div className="dash-kpi-bottom">
                <strong className="dash-kpi-val">{summary.formattedTotalGrossVolumeUgx}</strong>
                <span className="dash-kpi-note">MTN + Airtel<br />Verified Integer UGX</span>
              </div>
            </div>
          </article>

          <article className="dash-kpi-card">
            <div className="dash-kpi-top">
              <div className="dash-kpi-icon">
                <ArrowDownLeft size={18} />
              </div>
              <span className="delta-pill up">{summary.deposits.count} Deposits</span>
            </div>
            <div>
              <div className="dash-kpi-label">Total Deposits</div>
              <div className="dash-kpi-bottom">
                <strong className="dash-kpi-val">{summary.deposits.formattedUgx}</strong>
                <span className="dash-kpi-note">Cash In /<br />Float Out</span>
              </div>
            </div>
          </article>

          <article className="dash-kpi-card">
            <div className="dash-kpi-top">
              <div className="dash-kpi-icon">
                <ArrowUpRight size={18} />
              </div>
              <span className="delta-pill down">1 Unmatched</span>
            </div>
            <div>
              <div className="dash-kpi-label">Total Withdrawals</div>
              <div className="dash-kpi-bottom">
                <strong className="dash-kpi-val">{summary.withdrawals.formattedUgx}</strong>
                <span className="dash-kpi-note">Includes TXN-034<br />&amp; TXN-028</span>
              </div>
            </div>
          </article>

          <article className="dash-kpi-card">
            <div className="dash-kpi-top">
              <div className="dash-kpi-icon">
                <Coins size={18} />
              </div>
              <span className="delta-pill up">Net +{Math.round(summary.fees.netFeeUgx / 1000)}k</span>
            </div>
            <div>
              <div className="dash-kpi-label">Net Fee Income</div>
              <div className="dash-kpi-bottom">
                <strong className="dash-kpi-val">{summary.fees.formattedNetFeeUgx}</strong>
                <span className="dash-kpi-note">Earned {summary.fees.formattedCommissionsEarnedUgx}<br />Charges {summary.fees.formattedChargesPaidUgx}</span>
              </div>
            </div>
          </article>
        </div>

        {/* Right Card: Category Statistic Pie (PinenMFB "Product Statistic") */}
        <article className="sage-stat-card">
          <div className="card-header-row">
            <div>
              <h3>Category Statistic</h3>
              <p className="card-header-sub">
                {hoveredSlice ? `${hoveredSlice.label}: ${FinancialEngine.formatUgx(hoveredSlice.value)} (${hoveredSlice.pct}%)` : "Track daily UGX flow mix"}
              </p>
            </div>
            <select
              id="dashboard-provider-select"
              className="select-clean"
              aria-label="Provider scope"
              value={provider}
              onChange={(e) => onProviderChange(e.target.value)}
            >
              <option value="ALL">All Providers</option>
              <option value="MTN_MOMO">MTN MoMo</option>
              <option value="AIRTEL_MONEY">Airtel Money</option>
            </select>
          </div>

          <div style={{ display: "grid", placeItems: "center", padding: "8px 0" }}>
            <svg viewBox="0 0 200 200" width="188" height="188" role="img" aria-label="Category share pie chart">
              {pieSlices.map((slice) => (
                <path
                  key={slice.label}
                  d={slice.d}
                  fill={slice.color}
                  stroke="#ffffff"
                  strokeWidth="2"
                  style={{ cursor: "pointer", opacity: hoveredSlice && hoveredSlice.label !== slice.label ? 0.72 : 1 }}
                  onMouseEnter={() => setHoveredSlice(slice)}
                  onMouseLeave={() => setHoveredSlice(null)}
                />
              ))}
            </svg>
          </div>

          <div className="stat-breakdown-list">
            {pieSlices.slice(0, 3).map((item) => (
              <div key={item.label} className="stat-breakdown-row">
                <span style={{ fontWeight: 600 }}>{item.label}</span>
                <span className="num" style={{ fontWeight: 700 }}>{FinancialEngine.formatUgx(item.value)}</span>
                <span className={`delta-pill ${item.pill}`}>{item.pct}%</span>
              </div>
            ))}
          </div>
        </article>
      </div>

      {/* Bottom Row: Grouped Bar Chart + Bubble/Progress Breakdown */}
      <div className="dash-bottom-grid">
        <article className="white-panel" style={{ marginBottom: 0 }}>
          <div className="card-header-row">
            <div>
              <h3>Cash &amp; Float Movement</h3>
              <p className="card-header-sub">
                {hoveredBar
                  ? `${hoveredBar.label} — Cash In: ${FinancialEngine.formatUgx(hoveredBar.inflow)} · Cash/Float Out: ${FinancialEngine.formatUgx(hoveredBar.outflow)}`
                  : "Counter Cash Inflow vs. Cash / E-Float Outflow (UGX)"}
              </p>
            </div>
            <button type="button" className="btn-outline-light" onClick={() => onNavigate("transactions")}>
              Inspect 40 Records
            </button>
          </div>

          <div className="chart-legend">
            <span><i className="legend-dot" style={{ background: "#12b76a" }} />Cash In / Deposit</span>
            <span><i className="legend-dot" style={{ background: "#0b3b24" }} />Cash Out / E-Float Disbursed</span>
          </div>

          <svg viewBox="0 0 640 220" width="100%" height="210" role="img" aria-label="Cash and float movement grouped bar chart">
            {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
              const y = 180 - ratio * 145;
              const labelVal = `${Math.round((maxBar * ratio) / 1000000)}M`;
              return (
                <g key={ratio}>
                  <line x1="46" y1={y} x2="620" y2={y} stroke="#eef1f4" strokeWidth="1" />
                  <text x="36" y={y + 4} textAnchor="end" fontSize="10.5" fill="#8792a2">{labelVal}</text>
                </g>
              );
            })}
            {barCategories.map((b, idx) => {
              const groupX = 76 + idx * 92;
              const inH = Math.max(4, (b.inflow / maxBar) * 145);
              const outH = Math.max(4, (b.outflow / maxBar) * 145);
              return (
                <g
                  key={b.label}
                  style={{ cursor: "pointer" }}
                  onMouseEnter={() => setHoveredBar(b)}
                  onMouseLeave={() => setHoveredBar(null)}
                >
                  <rect x={groupX} y={180 - inH} width="18" height={inH} rx="9" fill="#12b76a" />
                  <rect x={groupX + 24} y={180 - outH} width="18" height={outH} rx="9" fill="#0b3b24" />
                  <text x={groupX + 21} y="202" textAnchor="middle" fontSize="11.5" fill="#525e6e">{b.label}</text>
                </g>
              );
            })}
          </svg>
        </article>

        <article className="white-panel" style={{ marginBottom: 0 }}>
          <div className="card-header-row">
            <div>
              <h3>Provider &amp; Risk Split</h3>
              <p className="card-header-sub">Volume share &amp; audit verification</p>
            </div>
            <button type="button" className="btn-outline-light" onClick={() => onNavigate("reconciliation")}>
              Reconcile
            </button>
          </div>

          <div className="growth-split">
            <svg viewBox="0 0 150 140" width="150" height="140" role="img" aria-label="Provider and verification proportional bubbles">
              <circle cx="54" cy="64" r="44" fill="#0b3b24" />
              <text x="54" y="68" textAnchor="middle" fill="#ffffff" fontSize="15" fontWeight="700">{mtnPct}%</text>
              <circle cx="96" cy="40" r="24" fill="#16a34a" stroke="#ffffff" strokeWidth="2" />
              <text x="96" y="44" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="700">{verifiedPct}%</text>
              <circle cx="104" cy="88" r="32" fill="#0f4d30" stroke="#ffffff" strokeWidth="2" />
              <text x="104" y="92" textAnchor="middle" fill="#ffffff" fontSize="13" fontWeight="700">{airtelPct}%</text>
              <circle cx="62" cy="112" r="20" fill="#22c55e" stroke="#ffffff" strokeWidth="2" />
              <text x="62" y="116" textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="700">{reviewPct}%</text>
            </svg>

            <div className="growth-bars">
              <div className="growth-bar-item">
                <label><span>MTN MoMo</span><span>{mtnPct}%</span></label>
                <div className="progress-track"><div className="progress-fill" style={{ width: `${mtnPct}%` }} /></div>
              </div>
              <div className="growth-bar-item">
                <label><span>Airtel Money</span><span>{airtelPct}%</span></label>
                <div className="progress-track"><div className="progress-fill" style={{ width: `${airtelPct}%`, background: "#15803d" }} /></div>
              </div>
              <div className="growth-bar-item">
                <label><span>Verified Status</span><span>{verifiedPct}%</span></label>
                <div className="progress-track"><div className="progress-fill" style={{ width: `${verifiedPct}%`, background: "#16a34a" }} /></div>
              </div>
              <div className="growth-bar-item">
                <label><span>Needs Review</span><span>{reviewPct}%</span></label>
                <div className="progress-track"><div className="progress-fill" style={{ width: `${reviewPct}%`, background: "#dc2626" }} /></div>
              </div>
            </div>
          </div>
        </article>
      </div>

      {/* All 10 Categories & Operational Insights */}
      <div className="grid-2" style={{ marginTop: 16 }}>
        <article className="white-panel" style={{ marginBottom: 0 }}>
          <h3>All 10 Deterministic Categories</h3>
          <div style={{ overflowX: "auto" }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Category</th>
                  <th className="num">Count</th>
                  <th className="num">Total (UGX)</th>
                </tr>
              </thead>
              <tbody>
                {summary.categoryTotals.map((cat) => (
                  <tr key={cat.category}>
                    <td><code>{cat.category}</code></td>
                    <td className="num">{cat.count}</td>
                    <td className="num" style={{ fontWeight: 600 }}>{cat.formattedUgx}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>

        <article className="white-panel" style={{ marginBottom: 0 }}>
          <h3>Operational Insights &amp; Accounting Basis</h3>
          <ul style={{ paddingLeft: 18, margin: "10px 0", display: "grid", gap: 10, fontSize: 13 }}>
            {summary.insights.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
          <p style={{ fontSize: 12, color: "var(--ink-600)", marginTop: 12 }}>
            {summary.calculationBoundaryNote}
          </p>
        </article>
      </div>
    </section>
  );
}
