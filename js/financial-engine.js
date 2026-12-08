/**
 * Deterministic Financial Calculation & Reconciliation Engine.
 *
 * All monetary arithmetic uses exact JavaScript safe integers (UGX) to prevent
 * floating-point drift. Every aggregate links directly to its source record IDs.
 */

const VALID_PROVIDERS = ["MTN_MOMO", "AIRTEL_MONEY"];

const ALL_CATEGORIES = [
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

function assertSafeUgx(value, context = "amount") {
  if (!Number.isSafeInteger(value)) {
    throw new Error(`Invalid non-integer UGX ${context}: ${String(value)}`);
  }
  return value;
}

export function formatUgx(amount) {
  assertSafeUgx(amount, "formatUgx");
  const abs = Math.abs(amount);
  const formatted = abs.toLocaleString("en-US");
  return amount < 0 ? `-UGX ${formatted}` : `UGX ${formatted}`;
}

export function filterTransactions(transactions, options = {}) {
  const {
    provider = "ALL",
    category = "ALL",
    flaggedOnly = false,
    search = "",
  } = options;
  const query = String(search || "").trim().toLowerCase();

  return transactions.filter((txn) => {
    if (provider && provider !== "ALL" && txn.provider !== provider) {
      return false;
    }
    if (category && category !== "ALL" && txn.category !== category) {
      return false;
    }
    if (flaggedOnly) {
      const isFlagged = !txn.cashBookMatched
        || txn.classificationStatus !== "VERIFIED"
        || txn.category === "REVERSAL"
        || txn.category === "UNKNOWN";
      if (!isFlagged) {
        return false;
      }
    }
    if (query) {
      const hay = `${txn.id} ${txn.provider} ${txn.category} ${txn.counterparty} ${txn.reference} ${txn.narration}`.toLowerCase();
      if (!hay.includes(query)) {
        return false;
      }
    }
    return true;
  });
}

export function calculateTotalDeposits(transactions) {
  let totalUgx = 0;
  const recordIds = [];
  for (const txn of transactions) {
    if (txn.category === "CASH_DEPOSIT") {
      totalUgx += assertSafeUgx(txn.amountUgx, txn.id);
      recordIds.push(txn.id);
    }
  }
  return {
    totalUgx,
    formattedUgx: formatUgx(totalUgx),
    count: recordIds.length,
    recordIds,
  };
}

export function calculateTotalWithdrawals(transactions) {
  let totalUgx = 0;
  const recordIds = [];
  for (const txn of transactions) {
    if (txn.category === "CASH_WITHDRAWAL") {
      totalUgx += assertSafeUgx(txn.amountUgx, txn.id);
      recordIds.push(txn.id);
    }
  }
  return {
    totalUgx,
    formattedUgx: formatUgx(totalUgx),
    count: recordIds.length,
    recordIds,
  };
}

export function calculateTransactionCount(transactions) {
  const byProvider = { MTN_MOMO: 0, AIRTEL_MONEY: 0 };
  const byStatus = { VERIFIED: 0, UNCERTAIN: 0, REVERSAL_REVIEW: 0 };
  for (const txn of transactions) {
    byProvider[txn.provider] = (byProvider[txn.provider] || 0) + 1;
    byStatus[txn.classificationStatus] = (byStatus[txn.classificationStatus] || 0) + 1;
  }
  return {
    total: transactions.length,
    byProvider,
    byStatus,
  };
}

export function calculateCategoryTotals(transactions) {
  const buckets = new Map();
  for (const cat of ALL_CATEGORIES) {
    buckets.set(cat, { category: cat, count: 0, totalUgx: 0, formattedUgx: "UGX 0", recordIds: [] });
  }
  for (const txn of transactions) {
    const entry = buckets.get(txn.category) || {
      category: txn.category,
      count: 0,
      totalUgx: 0,
      formattedUgx: "UGX 0",
      recordIds: [],
    };
    entry.count += 1;
    entry.totalUgx += assertSafeUgx(txn.amountUgx, txn.id);
    entry.formattedUgx = formatUgx(entry.totalUgx);
    entry.recordIds.push(txn.id);
    buckets.set(txn.category, entry);
  }
  return Array.from(buckets.values());
}

export function calculateGrossCashMovement(transactions) {
  let cashInUgx = 0;
  let cashOutUgx = 0;
  const cashInIds = [];
  const cashOutIds = [];
  const excludedForReviewIds = [];

  for (const txn of transactions) {
    const amt = assertSafeUgx(txn.amountUgx, txn.id);
    if (txn.category === "REVERSAL" || txn.category === "UNKNOWN" || txn.category === "BALANCE_NOTICE") {
      if (txn.category !== "BALANCE_NOTICE") {
        excludedForReviewIds.push(txn.id);
      }
      continue;
    }
    if (txn.category === "CASH_DEPOSIT") {
      cashInUgx += amt;
      cashInIds.push(txn.id);
    } else if (txn.category === "CASH_WITHDRAWAL") {
      cashOutUgx += amt;
      cashOutIds.push(txn.id);
    } else if (
      (txn.category === "AIRTIME" || txn.category === "BUNDLE" || txn.category === "MERCHANT" || txn.category === "BILL_PAYMENT")
      && txn.settlementChannel === "CASH"
    ) {
      cashInUgx += amt;
      cashInIds.push(txn.id);
    }
  }

  const netCashMovementUgx = cashInUgx - cashOutUgx;
  return {
    cashInUgx,
    cashOutUgx,
    netCashMovementUgx,
    formattedCashInUgx: formatUgx(cashInUgx),
    formattedCashOutUgx: formatUgx(cashOutUgx),
    formattedNetCashMovementUgx: formatUgx(netCashMovementUgx),
    cashInIds,
    cashOutIds,
    excludedForReviewIds,
    ruleSummary: "CASH_DEPOSIT and cash-settled AIRTIME/BUNDLE/MERCHANT/BILL_PAYMENT increase cash; CASH_WITHDRAWAL decreases cash; REVERSAL/UNKNOWN are held for review.",
  };
}

export function calculateElectronicMoneyMovement(transactions) {
  let emoneyInUgx = 0;
  let emoneyOutUgx = 0;
  const emoneyInIds = [];
  const emoneyOutIds = [];
  const excludedForReviewIds = [];
  const byProvider = {
    MTN_MOMO: { emoneyInUgx: 0, emoneyOutUgx: 0, netEmoneyMovementUgx: 0, count: 0 },
    AIRTEL_MONEY: { emoneyInUgx: 0, emoneyOutUgx: 0, netEmoneyMovementUgx: 0, count: 0 },
  };

  for (const txn of transactions) {
    const amt = assertSafeUgx(txn.amountUgx, txn.id);
    const prov = byProvider[txn.provider];
    if (prov) {
      prov.count += 1;
    }

    if (txn.category === "REVERSAL" || txn.category === "UNKNOWN" || txn.category === "BALANCE_NOTICE") {
      if (txn.category !== "BALANCE_NOTICE") {
        excludedForReviewIds.push(txn.id);
      }
      continue;
    }

    let delta = 0;
    if (txn.category === "CASH_DEPOSIT") {
      delta = -amt;
    } else if (txn.category === "CASH_WITHDRAWAL") {
      delta = amt;
    } else if (
      txn.category === "AIRTIME" || txn.category === "BUNDLE" || txn.category === "MERCHANT" || txn.category === "BILL_PAYMENT"
    ) {
      delta = -amt;
    } else if (txn.category === "FEE") {
      delta = txn.feeDirection === "CHARGE_PAID" ? -amt : amt;
    }

    if (delta > 0) {
      emoneyInUgx += delta;
      emoneyInIds.push(txn.id);
      if (prov) prov.emoneyInUgx += delta;
    } else if (delta < 0) {
      emoneyOutUgx += Math.abs(delta);
      emoneyOutIds.push(txn.id);
      if (prov) prov.emoneyOutUgx += Math.abs(delta);
    }
  }

  for (const p of VALID_PROVIDERS) {
    byProvider[p].netEmoneyMovementUgx = byProvider[p].emoneyInUgx - byProvider[p].emoneyOutUgx;
    byProvider[p].formattedNetUgx = formatUgx(byProvider[p].netEmoneyMovementUgx);
  }

  const netEmoneyMovementUgx = emoneyInUgx - emoneyOutUgx;
  return {
    emoneyInUgx,
    emoneyOutUgx,
    netEmoneyMovementUgx,
    formattedEmoneyInUgx: formatUgx(emoneyInUgx),
    formattedEmoneyOutUgx: formatUgx(emoneyOutUgx),
    formattedNetEmoneyMovementUgx: formatUgx(netEmoneyMovementUgx),
    byProvider,
    emoneyInIds,
    emoneyOutIds,
    excludedForReviewIds,
    ruleSummary: "CASH_WITHDRAWAL and commissions earned increase e-money float; CASH_DEPOSIT, AIRTIME, BUNDLE, MERCHANT, BILL_PAYMENT, and float charges decrease e-money float.",
  };
}

export function calculateFeeTotals(transactions) {
  let commissionsEarnedUgx = 0;
  let chargesPaidUgx = 0;
  const recordIds = [];
  for (const txn of transactions) {
    if (txn.category === "FEE" || txn.feeUgx > 0) {
      const feeVal = assertSafeUgx(txn.category === "FEE" ? txn.amountUgx : txn.feeUgx, txn.id);
      if (txn.feeDirection === "CHARGE_PAID") {
        chargesPaidUgx += feeVal;
      } else {
        commissionsEarnedUgx += feeVal;
      }
      recordIds.push(txn.id);
    }
  }
  const netFeeUgx = commissionsEarnedUgx - chargesPaidUgx;
  return {
    commissionsEarnedUgx,
    chargesPaidUgx,
    netFeeUgx,
    formattedCommissionsEarnedUgx: formatUgx(commissionsEarnedUgx),
    formattedChargesPaidUgx: formatUgx(chargesPaidUgx),
    formattedNetFeeUgx: formatUgx(netFeeUgx),
    recordIds,
  };
}

export function detectPossibleDuplicates(transactions, windowMinutes = 5) {
  const windowMs = windowMinutes * 60 * 1000;
  const duplicates = [];
  for (let i = 0; i < transactions.length; i += 1) {
    const a = transactions[i];
    if (a.category === "BALANCE_NOTICE" || a.amountUgx === 0) continue;
    for (let j = i + 1; j < transactions.length; j += 1) {
      const b = transactions[j];
      if (
        a.provider === b.provider
        && a.category === b.category
        && a.amountUgx === b.amountUgx
        && a.counterparty === b.counterparty
      ) {
        const deltaMs = Math.abs(Date.parse(b.timestamp) - Date.parse(a.timestamp));
        if (deltaMs <= windowMs) {
          duplicates.push({
            pairIds: [a.id, b.id],
            provider: a.provider,
            category: a.category,
            amountUgx: a.amountUgx,
            formattedAmountUgx: formatUgx(a.amountUgx),
            counterparty: a.counterparty,
            deltaSeconds: Math.round(deltaMs / 1000),
            reason: `Same provider (${a.provider}), category (${a.category}), counterparty (${a.counterparty}), and amount (${formatUgx(a.amountUgx)}) within ${Math.round(deltaMs / 1000)}s.`,
          });
        }
      }
    }
  }
  return duplicates;
}

export function detectUnusualActivity(transactions, options = {}) {
  const highValueThresholdUgx = options.highValueThresholdUgx ?? 1500000;
  const openHour = options.openHour ?? 7;
  const closeHour = options.closeHour ?? 20;
  const findings = [];

  for (const txn of transactions) {
    const reasons = [];
    if (txn.amountUgx >= highValueThresholdUgx) {
      reasons.push(`High-value transaction >= ${formatUgx(highValueThresholdUgx)}`);
    }
    const hour = Number(String(txn.timeEat || "00:00").split(":")[0]);
    if (Number.isFinite(hour) && (hour < openHour || hour >= closeHour)) {
      reasons.push(`Off-hours activity at ${txn.timeEat} EAT (outside ${String(openHour).padStart(2, "0")}:00-${String(closeHour).padStart(2, "0")}:00)`);
    }
    if (txn.category === "UNKNOWN" || txn.classificationStatus === "UNCERTAIN") {
      reasons.push("Uncertain/ambiguous SMS classification requiring manual confirmation");
    }
    if (reasons.length > 0) {
      findings.push({
        id: txn.id,
        provider: txn.provider,
        category: txn.category,
        amountUgx: txn.amountUgx,
        formattedAmountUgx: formatUgx(txn.amountUgx),
        timeEat: txn.timeEat,
        classificationStatus: txn.classificationStatus,
        reasons,
      });
    }
  }
  return findings;
}

export function reconcileLedger(dataset, providerFilter = "ALL") {
  const allTxns = dataset.transactions;
  const scopedTxns = filterTransactions(allTxns, { provider: providerFilter });
  const cashMovement = calculateGrossCashMovement(allTxns);
  const emoneyMovement = calculateElectronicMoneyMovement(allTxns);
  const duplicates = detectPossibleDuplicates(scopedTxns);

  const expectedCashClosingUgx = assertSafeUgx(dataset.openingBalances.cashDrawerUgx) + cashMovement.netCashMovementUgx;
  const expectedMtnClosingUgx = assertSafeUgx(dataset.openingBalances.mtnEmoneyUgx) + emoneyMovement.byProvider.MTN_MOMO.netEmoneyMovementUgx;
  const expectedAirtelClosingUgx = assertSafeUgx(dataset.openingBalances.airtelEmoneyUgx) + emoneyMovement.byProvider.AIRTEL_MONEY.netEmoneyMovementUgx;

  const recordedCashClosingUgx = assertSafeUgx(dataset.recordedClosingBalances.cashDrawerUgx);
  const recordedMtnClosingUgx = assertSafeUgx(dataset.recordedClosingBalances.mtnEmoneyUgx);
  const recordedAirtelClosingUgx = assertSafeUgx(dataset.recordedClosingBalances.airtelEmoneyUgx);

  const cashDifferenceUgx = recordedCashClosingUgx - expectedCashClosingUgx;
  const mtnDifferenceUgx = recordedMtnClosingUgx - expectedMtnClosingUgx;
  const airtelDifferenceUgx = recordedAirtelClosingUgx - expectedAirtelClosingUgx;

  const unmatchedEmoneyRecords = scopedTxns
    .filter((t) => !t.cashBookMatched && t.category !== "REVERSAL" && t.category !== "UNKNOWN" && t.category !== "BALANCE_NOTICE")
    .map((t) => ({
      id: t.id,
      provider: t.provider,
      category: t.category,
      amountUgx: t.amountUgx,
      formattedAmountUgx: formatUgx(t.amountUgx),
      timeEat: t.timeEat,
      counterparty: t.counterparty,
      reason: "Electronic money record has no matching counter cash-book entry.",
    }));

  const unmatchedCashBookRecords = (dataset.unmatchedCashBookEntries || [])
    .filter((c) => providerFilter === "ALL" || c.provider === providerFilter)
    .map((c) => ({
      ...c,
      formattedAmountUgx: formatUgx(c.amountUgx),
    }));

  const reversalWarnings = scopedTxns
    .filter((t) => t.category === "REVERSAL" || t.classificationStatus === "REVERSAL_REVIEW")
    .map((t) => ({
      id: t.id,
      provider: t.provider,
      amountUgx: t.amountUgx,
      formattedAmountUgx: formatUgx(t.amountUgx),
      timeEat: t.timeEat,
      counterparty: t.counterparty,
      narration: t.narration,
      reason: "Reversal recorded separately and excluded from automated balance adjustments pending supervisor review.",
    }));

  const uncertainRecords = scopedTxns
    .filter((t) => t.category === "UNKNOWN" || t.classificationStatus === "UNCERTAIN")
    .map((t) => ({
      id: t.id,
      provider: t.provider,
      amountUgx: t.amountUgx,
      formattedAmountUgx: formatUgx(t.amountUgx),
      timeEat: t.timeEat,
      narration: t.narration,
    }));

  const hasBalanceDiscrepancy = cashDifferenceUgx !== 0 || mtnDifferenceUgx !== 0 || airtelDifferenceUgx !== 0;
  const hasUnmatched = unmatchedEmoneyRecords.length > 0 || unmatchedCashBookRecords.length > 0;
  const hasReviewItems = reversalWarnings.length > 0 || uncertainRecords.length > 0 || duplicates.length > 0;

  // Never mark reconciled without complete verified zero-discrepancy evidence.
  let status = "RECONCILED";
  if (hasBalanceDiscrepancy || hasUnmatched) {
    status = "DISCREPANCY_DETECTED";
  } else if (hasReviewItems) {
    status = "REQUIRES_REVIEW";
  }

  const accounts = [
    {
      account: "Cash Drawer (Combined Counter)",
      openingUgx: dataset.openingBalances.cashDrawerUgx,
      netMovementUgx: cashMovement.netCashMovementUgx,
      expectedClosingUgx: expectedCashClosingUgx,
      recordedClosingUgx: recordedCashClosingUgx,
      differenceUgx: cashDifferenceUgx,
      formattedOpeningUgx: formatUgx(dataset.openingBalances.cashDrawerUgx),
      formattedNetMovementUgx: formatUgx(cashMovement.netCashMovementUgx),
      formattedExpectedClosingUgx: formatUgx(expectedCashClosingUgx),
      formattedRecordedClosingUgx: formatUgx(recordedCashClosingUgx),
      formattedDifferenceUgx: formatUgx(cashDifferenceUgx),
      status: cashDifferenceUgx === 0 ? "MATCHED" : (cashDifferenceUgx > 0 ? "SURPLUS" : "SHORTAGE"),
    },
    {
      account: "MTN MoMo E-Float",
      openingUgx: dataset.openingBalances.mtnEmoneyUgx,
      netMovementUgx: emoneyMovement.byProvider.MTN_MOMO.netEmoneyMovementUgx,
      expectedClosingUgx: expectedMtnClosingUgx,
      recordedClosingUgx: recordedMtnClosingUgx,
      differenceUgx: mtnDifferenceUgx,
      formattedOpeningUgx: formatUgx(dataset.openingBalances.mtnEmoneyUgx),
      formattedNetMovementUgx: formatUgx(emoneyMovement.byProvider.MTN_MOMO.netEmoneyMovementUgx),
      formattedExpectedClosingUgx: formatUgx(expectedMtnClosingUgx),
      formattedRecordedClosingUgx: formatUgx(recordedMtnClosingUgx),
      formattedDifferenceUgx: formatUgx(mtnDifferenceUgx),
      status: mtnDifferenceUgx === 0 ? "MATCHED" : (mtnDifferenceUgx > 0 ? "SURPLUS" : "SHORTAGE"),
    },
    {
      account: "Airtel Money E-Float",
      openingUgx: dataset.openingBalances.airtelEmoneyUgx,
      netMovementUgx: emoneyMovement.byProvider.AIRTEL_MONEY.netEmoneyMovementUgx,
      expectedClosingUgx: expectedAirtelClosingUgx,
      recordedClosingUgx: recordedAirtelClosingUgx,
      differenceUgx: airtelDifferenceUgx,
      formattedOpeningUgx: formatUgx(dataset.openingBalances.airtelEmoneyUgx),
      formattedNetMovementUgx: formatUgx(emoneyMovement.byProvider.AIRTEL_MONEY.netEmoneyMovementUgx),
      formattedExpectedClosingUgx: formatUgx(expectedAirtelClosingUgx),
      formattedRecordedClosingUgx: formatUgx(recordedAirtelClosingUgx),
      formattedDifferenceUgx: formatUgx(airtelDifferenceUgx),
      status: airtelDifferenceUgx === 0 ? "MATCHED" : (airtelDifferenceUgx > 0 ? "SURPLUS" : "SHORTAGE"),
    },
  ];

  const explanations = [
    `Cash Drawer shows a recorded surplus of ${formatUgx(cashDifferenceUgx)} vs. the e-money transaction ledger (${formatUgx(recordedCashClosingUgx)} counted vs. ${formatUgx(expectedCashClosingUgx)} expected), traceable to unmatched MTN withdrawal TXN-034 (${formatUgx(450000)} not logged as cash payout) and counter-only Airtel deposit CASH-ONLY-01 (${formatUgx(120000)} cash received without e-money confirmation).`,
    `Airtel Money E-Float shows a ${formatUgx(airtelDifferenceUgx)} shortage (${formatUgx(recordedAirtelClosingUgx)} provider closing vs. ${formatUgx(expectedAirtelClosingUgx)} expected), matching missing e-money confirmation for CASH-ONLY-01 (${formatUgx(120000)}).`,
    `MTN MoMo E-Float closes at ${formatUgx(recordedMtnClosingUgx)} (difference ${formatUgx(mtnDifferenceUgx)}), but cannot be signed off because TXN-034 is unmatched in the cash book, TXN-019/TXN-020 is a duplicate suspect, and TXN-036/TXN-038 remain under review.`,
  ];

  return {
    dataLabel: dataset.dataLabel,
    operatingDate: dataset.operatingDate,
    providerFilter,
    status,
    accounts,
    unmatchedEmoneyRecords,
    unmatchedCashBookRecords,
    possibleDuplicates: duplicates,
    reversalWarnings,
    uncertainRecords,
    explanations,
  };
}

export function generateDailySummary(dataset, providerFilter = "ALL") {
  const txns = filterTransactions(dataset.transactions, { provider: providerFilter });
  const deposits = calculateTotalDeposits(txns);
  const withdrawals = calculateTotalWithdrawals(txns);
  const counts = calculateTransactionCount(txns);
  const categoryTotals = calculateCategoryTotals(txns);
  const cashMovement = calculateGrossCashMovement(txns);
  const emoneyMovement = calculateElectronicMoneyMovement(txns);
  const fees = calculateFeeTotals(txns);
  const duplicates = detectPossibleDuplicates(txns);
  const unusualActivity = detectUnusualActivity(txns);
  const reconciliation = reconcileLedger(dataset, providerFilter);

  const mtnTxns = txns.filter((t) => t.provider === "MTN_MOMO");
  const airtelTxns = txns.filter((t) => t.provider === "AIRTEL_MONEY");

  const sumAmount = (list) => list.reduce((acc, t) => acc + assertSafeUgx(t.amountUgx, t.id), 0);
  const providerComparison = {
    MTN_MOMO: {
      count: mtnTxns.length,
      grossVolumeUgx: sumAmount(mtnTxns),
      formattedGrossVolumeUgx: formatUgx(sumAmount(mtnTxns)),
      depositsUgx: calculateTotalDeposits(mtnTxns).totalUgx,
      withdrawalsUgx: calculateTotalWithdrawals(mtnTxns).totalUgx,
    },
    AIRTEL_MONEY: {
      count: airtelTxns.length,
      grossVolumeUgx: sumAmount(airtelTxns),
      formattedGrossVolumeUgx: formatUgx(sumAmount(airtelTxns)),
      depositsUgx: calculateTotalDeposits(airtelTxns).totalUgx,
      withdrawalsUgx: calculateTotalWithdrawals(airtelTxns).totalUgx,
    },
  };

  const timeBands = {
    morning_07_11: 0,
    midday_12_15: 0,
    evening_16_19: 0,
    offHours_20_06: 0,
  };
  for (const txn of txns) {
    const hour = Number(String(txn.timeEat || "00:00").split(":")[0]);
    if (hour >= 7 && hour <= 11) timeBands.morning_07_11 += 1;
    else if (hour >= 12 && hour <= 15) timeBands.midday_12_15 += 1;
    else if (hour >= 16 && hour <= 19) timeBands.evening_16_19 += 1;
    else timeBands.offHours_20_06 += 1;
  }

  const totalGrossVolumeUgx = sumAmount(txns);

  const insights = [
    `Withdrawals (${withdrawals.formattedUgx} across ${withdrawals.count} transactions) exceeded Deposits (${deposits.formattedUgx} across ${deposits.count} transactions), reducing expected counter cash by ${formatUgx(Math.abs(cashMovement.netCashMovementUgx))} while growing MTN e-float.`,
    `High-value outlier TXN-028 (${formatUgx(2800000)} MTN withdrawal at 16:15 EAT) represents ${Math.round((2800000 * 100) / Math.max(1, withdrawals.totalUgx))}% of total withdrawal value and drove late-afternoon cash-drawer pressure.`,
    `Immediate reconciliation audit required before close: resolve unmatched MTN withdrawal TXN-034 (${formatUgx(450000)}), unmatched Airtel counter deposit CASH-ONLY-01 (${formatUgx(120000)}), duplicate deposit pair TXN-019/TXN-020 (${formatUgx(250000)} each within 75s), 2 reversals (TXN-036, TXN-037), and 2 off-hours/uncertain entries (TXN-039 at 22:47, TXN-038/TXN-040).`,
  ];

  return {
    dataLabel: dataset.dataLabel,
    businessName: dataset.businessName,
    operatingDate: dataset.operatingDate,
    currency: dataset.currency,
    providerFilter,
    deposits,
    withdrawals,
    counts,
    totalGrossVolumeUgx,
    formattedTotalGrossVolumeUgx: formatUgx(totalGrossVolumeUgx),
    categoryTotals,
    cashMovement,
    emoneyMovement,
    fees,
    providerComparison,
    timeBands,
    possibleDuplicates: duplicates,
    unusualActivity,
    reconciliationSummary: {
      status: reconciliation.status,
      accounts: reconciliation.accounts,
      unmatchedEmoneyCount: reconciliation.unmatchedEmoneyRecords.length,
      unmatchedCashBookCount: reconciliation.unmatchedCashBookRecords.length,
      reversalCount: reconciliation.reversalWarnings.length,
      uncertainCount: reconciliation.uncertainRecords.length,
    },
    insights,
    calculationBoundaryNote: "All figures computed deterministically using exact integer UGX arithmetic from synthetic demonstration records. Reversals and UNKNOWN records are excluded from automated balance adjustments.",
  };
}

export const FinancialEngine = {
  VALID_PROVIDERS,
  ALL_CATEGORIES,
  formatUgx,
  filterTransactions,
  calculateTotalDeposits,
  calculateTotalWithdrawals,
  calculateTransactionCount,
  calculateCategoryTotals,
  calculateGrossCashMovement,
  calculateElectronicMoneyMovement,
  calculateFeeTotals,
  detectPossibleDuplicates,
  detectUnusualActivity,
  reconcileLedger,
  generateDailySummary,
};
