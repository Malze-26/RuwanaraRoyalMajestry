// Instant booking: a customer's new booking starts as PENDING and holds its dates
// (or hall time slot) while they pay online. Once a payment completes, the booking
// is confirmed automatically. If they never pay, the hold lapses after
// PAYMENT_HOLD_MINUTES and the dates are free again. No staff approval is needed.

const PAYMENT_HOLD_MINUTES = 15;

// The first online payment must cover at least this percentage of the total.
const MIN_DEPOSIT_PERCENT = 30;

function holdCutoff(now = new Date()) {
  return new Date(now.getTime() - PAYMENT_HOLD_MINUTES * 60 * 1000);
}

/**
 * Prisma `where` fragment for rows that block their dates or time slot:
 * confirmed statuses, plus PENDING rows that are paid or still inside their payment hold.
 * A new checkout session (PENDING payment) restarts the hold.
 */
function blockingWhere(confirmedStatuses, cutoff = holdCutoff()) {
  return {
    OR: [
      { status: { in: [...confirmedStatuses] } },
      {
        status: 'PENDING',
        OR: [
          { createdAt: { gte: cutoff } },
          { payments: { some: { paymentStatus: 'PENDING', createdAt: { gte: cutoff } } } },
          { payments: { some: { paymentStatus: 'COMPLETED' } } },
        ],
      },
    ],
  };
}

/** Rows that win over a payment being completed: confirmed, or PENDING and already paid. */
function confirmedOrPaidWhere(confirmedStatuses) {
  return {
    OR: [
      { status: { in: [...confirmedStatuses] } },
      { status: 'PENDING', payments: { some: { paymentStatus: 'COMPLETED' } } },
    ],
  };
}

/** When an unpaid PENDING booking's hold ends (null when it is not an unpaid hold). */
function holdExpiresAt(row) {
  if (!row || row.status !== 'PENDING') return null;
  const payments = row.payments || [];
  if (payments.some((p) => p.paymentStatus === 'COMPLETED')) return null;
  let latest = new Date(row.createdAt).getTime();
  for (const p of payments) {
    if (p.paymentStatus === 'PENDING' && p.createdAt) {
      latest = Math.max(latest, new Date(p.createdAt).getTime());
    }
  }
  return new Date(latest + PAYMENT_HOLD_MINUTES * 60 * 1000);
}

/** Smallest first payment that confirms a booking, rounded up to the cent. Whole-cent maths, same as the website. */
function minimumDeposit(total) {
  const cents = Math.round(Number(total || 0) * 100);
  return Math.ceil((cents * MIN_DEPOSIT_PERCENT) / 100) / 100;
}

module.exports = {
  PAYMENT_HOLD_MINUTES,
  MIN_DEPOSIT_PERCENT,
  holdCutoff,
  blockingWhere,
  confirmedOrPaidWhere,
  holdExpiresAt,
  minimumDeposit,
};
