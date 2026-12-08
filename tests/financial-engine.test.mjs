import assert from "node:assert/strict";
import test from "node:test";
import { SYNTHETIC_DATASET } from "../js/synthetic-data.js";
import { FinancialEngine } from "../js/financial-engine.js";

test("synthetic dataset is deeply frozen, labeled, and has 40 records across 2 providers and 10 categories", () => {
  assert.equal(SYNTHETIC_DATASET.dataLabel, "SYNTHETIC DEMONSTRATION DATA");
  assert.equal(SYNTHETIC_DATASET.currency, "UGX");
  assert.equal(SYNTHETIC_DATASET.transactions.length, 40);
  assert.deepEqual(SYNTHETIC_DATASET.providers, ["MTN_MOMO", "AIRTEL_MONEY"]);
  assert.equal(SYNTHETIC_DATASET.categories.length, 10);
  assert.ok(Object.isFrozen(SYNTHETIC_DATASET));
  assert.ok(Object.isFrozen(SYNTHETIC_DATASET.transactions[0]));

  const cats = new Set(SYNTHETIC_DATASET.transactions.map((t) => t.category));
  assert.equal(cats.size, 10);
});

test("deterministic deposit, withdrawal, fee, and count calculations match exact integer UGX totals", () => {
  const txns = SYNTHETIC_DATASET.transactions;
  const deposits = FinancialEngine.calculateTotalDeposits(txns);
  const withdrawals = FinancialEngine.calculateTotalWithdrawals(txns);
  const counts = FinancialEngine.calculateTransactionCount(txns);
  const fees = FinancialEngine.calculateFeeTotals(txns);

  assert.equal(deposits.count, 10);
  assert.equal(deposits.totalUgx, 3850000);
  assert.equal(deposits.formattedUgx, "UGX 3,850,000");

  assert.equal(withdrawals.count, 9);
  assert.equal(withdrawals.totalUgx, 5970000);
  assert.equal(withdrawals.formattedUgx, "UGX 5,970,000");

  assert.equal(counts.total, 40);
  assert.equal(counts.byProvider.MTN_MOMO + counts.byProvider.AIRTEL_MONEY, 40);

  assert.equal(fees.commissionsEarnedUgx, 81500);
  assert.equal(fees.chargesPaidUgx, 4500);
  assert.equal(fees.netFeeUgx, 77000);
});

test("cash movement and electronic-money movement follow exact opposite signs and exclude reversals/unknowns", () => {
  const txns = SYNTHETIC_DATASET.transactions;
  const cash = FinancialEngine.calculateGrossCashMovement(txns);
  const emoney = FinancialEngine.calculateElectronicMoneyMovement(txns);

  assert.equal(cash.cashInUgx, 5630000);
  assert.equal(cash.cashOutUgx, 5970000);
  assert.equal(cash.netCashMovementUgx, -340000);
  assert.deepEqual(cash.excludedForReviewIds, ["TXN-036", "TXN-037", "TXN-038", "TXN-040"]);

  assert.equal(emoney.byProvider.MTN_MOMO.netEmoneyMovementUgx, 1532500);
  assert.equal(emoney.byProvider.AIRTEL_MONEY.netEmoneyMovementUgx, -1115500);
  assert.equal(emoney.netEmoneyMovementUgx, 417000);
  assert.deepEqual(emoney.excludedForReviewIds, ["TXN-036", "TXN-037", "TXN-038", "TXN-040"]);
});

test("duplicate detection, unusual activity detection, and reversal separation identify all seeded anomalies", () => {
  const txns = SYNTHETIC_DATASET.transactions;
  const duplicates = FinancialEngine.detectPossibleDuplicates(txns);
  assert.equal(duplicates.length, 1);
  assert.deepEqual(duplicates[0].pairIds, ["TXN-019", "TXN-020"]);
  assert.equal(duplicates[0].deltaSeconds, 75);

  const unusual = FinancialEngine.detectUnusualActivity(txns);
  const unusualIds = unusual.map((u) => u.id);
  assert.ok(unusualIds.includes("TXN-028"));
  assert.ok(unusualIds.includes("TXN-038"));
  assert.ok(unusualIds.includes("TXN-039"));
  assert.ok(unusualIds.includes("TXN-040"));
});

test("reconciliation calculates exact cash/e-money differences, unmatched items, and never marks reconciled with discrepancies", () => {
  const recon = FinancialEngine.reconcileLedger(SYNTHETIC_DATASET);
  assert.equal(recon.status, "DISCREPANCY_DETECTED");

  const cashAcct = recon.accounts.find((a) => a.account.includes("Cash Drawer"));
  const mtnAcct = recon.accounts.find((a) => a.account.includes("MTN MoMo"));
  const airtelAcct = recon.accounts.find((a) => a.account.includes("Airtel Money"));

  assert.equal(cashAcct.expectedClosingUgx, 8160000);
  assert.equal(cashAcct.recordedClosingUgx, 8730000);
  assert.equal(cashAcct.differenceUgx, 570000);

  assert.equal(mtnAcct.expectedClosingUgx, 13532500);
  assert.equal(mtnAcct.recordedClosingUgx, 13532500);
  assert.equal(mtnAcct.differenceUgx, 0);

  assert.equal(airtelAcct.expectedClosingUgx, 8384500);
  assert.equal(airtelAcct.recordedClosingUgx, 8264500);
  assert.equal(airtelAcct.differenceUgx, -120000);

  assert.equal(recon.unmatchedEmoneyRecords.length, 1);
  assert.equal(recon.unmatchedEmoneyRecords[0].id, "TXN-034");

  assert.equal(recon.unmatchedCashBookRecords.length, 1);
  assert.equal(recon.unmatchedCashBookRecords[0].cashBookId, "CASH-ONLY-01");

  assert.equal(recon.reversalWarnings.length, 2);
  assert.equal(recon.uncertainRecords.length, 2);
});

test("reconciliation refuses RECONCILED status when only reversals or uncertain records exist even with zero cash diff", () => {
  const cleanBalancesWithReversal = {
    dataLabel: "SYNTHETIC TEST",
    operatingDate: "2026-11-18",
    openingBalances: { cashDrawerUgx: 1000000, mtnEmoneyUgx: 1000000, airtelEmoneyUgx: 1000000 },
    recordedClosingBalances: { cashDrawerUgx: 1000000, mtnEmoneyUgx: 1000000, airtelEmoneyUgx: 1000000 },
    unmatchedCashBookEntries: [],
    transactions: [
      {
        id: "T-REV",
        timestamp: "2026-11-18T10:00:00+03:00",
        timeEat: "10:00",
        provider: "MTN_MOMO",
        category: "REVERSAL",
        amountUgx: 50000,
        feeUgx: 0,
        feeDirection: "NONE",
        settlementChannel: "INFO",
        counterparty: "25677***000",
        reference: "REV-1",
        cashBookMatched: false,
        cashBookId: null,
        classificationStatus: "REVERSAL_REVIEW",
        narration: "Reversal notice",
      },
    ],
  };
  const recon = FinancialEngine.reconcileLedger(cleanBalancesWithReversal);
  assert.equal(recon.status, "REQUIRES_REVIEW");
});

test("daily summary combines all metrics cleanly and supports provider filtering", () => {
  const full = FinancialEngine.generateDailySummary(SYNTHETIC_DATASET, "ALL");
  assert.equal(full.counts.total, 40);
  assert.equal(full.totalGrossVolumeUgx, 12146000);
  assert.equal(full.formattedTotalGrossVolumeUgx, "UGX 12,146,000");

  const mtnOnly = FinancialEngine.generateDailySummary(SYNTHETIC_DATASET, "MTN_MOMO");
  assert.equal(mtnOnly.deposits.totalUgx, 2750000);
  assert.equal(mtnOnly.withdrawals.totalUgx, 4970000);
});
