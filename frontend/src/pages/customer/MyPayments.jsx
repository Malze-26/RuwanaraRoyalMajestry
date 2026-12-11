import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, CreditCard, Receipt, ShieldCheck, Wallet } from 'lucide-react';
import {
  BOOKING_STATUS_BADGES,
  PAYMENT_SUMMARY_BADGES,
  formatLkr,
} from '../../api/bookingApi';
import paymentApi, {
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_BADGES,
  PAYMENT_TYPE_BADGES,
  PAYMENT_TYPE_LABELS,
} from '../../api/paymentApi';
import OnlinePaymentModal from '../../components/payments/OnlinePaymentModal';

export default function MyPayments() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [result, setResult] = useState({ payments: [], balances: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [payTarget, setPayTarget] = useState(null);

  const loadPayments = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await paymentApi.getMyPayments();
      setResult(data);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not load payment history.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPayments();
  }, [loadPayments]);

  useEffect(() => {
    const statusParam = searchParams.get('payment');
    const orderIdParam = searchParams.get('orderId');
    if (statusParam === 'success') {
      setNotice(
        `PayHere checkout completed${orderIdParam ? ` (Order ${orderIdParam})` : ''}. Your balance will reflect once verified.`
      );
      setSearchParams({}, { replace: true });
    } else if (statusParam === 'cancelled') {
      setError(
        `Online checkout was cancelled${orderIdParam ? ` (Order ${orderIdParam})` : ''}. You can retry anytime.`
      );
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const totals = useMemo(() => {
    const activeBalances = result.balances.filter(
      (b) => !['CANCELLED', 'REJECTED'].includes(b.status)
    );
    const totalBilled = activeBalances.reduce((sum, b) => sum + Number(b.total || 0), 0);
    const totalPaid = activeBalances.reduce((sum, b) => sum + Number(b.paid || 0), 0);
    const totalDue = activeBalances.reduce((sum, b) => sum + Number(b.balance || 0), 0);
    return { totalBilled, totalPaid, totalDue };
  }, [result.balances]);

  const visibleBalances = useMemo(() => {
    if (typeFilter === 'ALL') return result.balances;
    return result.balances.filter((b) => b.reservationType === typeFilter);
  }, [result.balances, typeFilter]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E8E2D6] pb-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#C5A46D]">
            Billing &amp; Receipts
          </p>
          <h1 className="mt-0.5 font-serif text-2xl font-bold text-[#123D35]">My Payments</h1>
          <p className="mt-0.5 text-sm text-[#26332F]/75">
            Track deposits, payment status, and remaining balances across your stays and events.
          </p>
        </div>
        <Link
          to="/customer/room-bookings"
          className="rounded-xl border border-[#E8E2D6] bg-white px-4 py-2 text-xs font-semibold text-[#123D35] hover:bg-[#F7F4ED]"
        >
          View Room Bookings
        </Link>
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {error}
        </div>
      )}

      {/* Summary KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#E8E2D6] bg-[#F7F4ED]/70 p-4">
          <div className="flex items-center justify-between text-xs font-medium text-[#26332F]/65">
            <span>Active Billed Total</span>
            <Wallet className="h-4 w-4 text-[#C5A46D]" />
          </div>
          <p className="mt-1.5 text-xl font-bold text-[#123D35]">
            {formatLkr(totals.totalBilled)}
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
          <div className="flex items-center justify-between text-xs font-medium text-emerald-800">
            <span>Total Paid</span>
            <ShieldCheck className="h-4 w-4 text-emerald-700" />
          </div>
          <p className="mt-1.5 text-xl font-bold text-emerald-900">
            {formatLkr(totals.totalPaid)}
          </p>
        </div>

        <div className="rounded-2xl border border-[#C5A46D]/40 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-medium text-[#26332F]/65">
            <span>Outstanding Balance</span>
            <CreditCard className="h-4 w-4 text-[#123D35]" />
          </div>
          <p className="mt-1.5 text-xl font-bold text-[#123D35]">
            {formatLkr(totals.totalDue)}
          </p>
        </div>
      </div>

      {/* Balances Section */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-serif text-lg font-bold text-[#123D35]">
            Reservation Balances
          </h2>
          <div className="flex gap-1.5">
            {[
              { id: 'ALL', label: 'All' },
              { id: 'ROOM', label: 'Rooms' },
              { id: 'HALL', label: 'Halls' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTypeFilter(tab.id)}
                className={`rounded-full px-3.5 py-1 text-xs font-semibold transition ${
                  typeFilter === tab.id
                    ? 'bg-[#123D35] text-[#F7F4ED]'
                    : 'border border-[#E8E2D6] bg-white text-[#26332F]/75 hover:bg-[#F7F4ED]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="mt-3 h-36 animate-pulse rounded-2xl bg-[#F7F4ED]" />
        ) : !visibleBalances.length ? (
          <p className="mt-3 rounded-xl border border-dashed border-[#E8E2D6] bg-[#F7F4ED]/50 p-6 text-center text-sm text-[#26332F]/70">
            No bookings or reservations found in this category.
          </p>
        ) : (
          <div className="mt-3 overflow-x-auto rounded-2xl border border-[#E8E2D6] bg-white">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F7F4ED] text-xs uppercase tracking-wider text-[#26332F]/70">
                <tr>
                  <th className="px-4 py-3">Reservation</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3">Paid</th>
                  <th className="px-4 py-3">Balance</th>
                  <th className="px-4 py-3">Payment Progress</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E2D6]">
                {visibleBalances.map((item) => {
                  const totalNum = Number(item.total || 0);
                  const paidNum = Number(item.paid || 0);
                  const pct = totalNum > 0 ? Math.min(100, Math.round((paidNum / totalNum) * 100)) : 0;
                  const statusCls =
                    BOOKING_STATUS_BADGES[item.status] || 'border-stone-200 bg-stone-100 text-stone-700';
                  const payCls =
                    PAYMENT_SUMMARY_BADGES[item.paymentSummaryStatus] ||
                    'border-stone-200 bg-stone-100 text-stone-700';

                  return (
                    <tr key={`${item.reference}-${item.id}`} className="hover:bg-[#F7F4ED]/40">
                      <td className="px-4 py-3">
                        <div className="font-mono text-xs font-bold text-[#123D35]">
                          {item.reference}
                        </div>
                        <div className="text-xs text-[#26332F]/75">{item.title}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          {item.status && (
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${statusCls}`}
                            >
                              {item.status.replaceAll('_', ' ')}
                            </span>
                          )}
                          {item.paymentSummaryStatus && (
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${payCls}`}
                            >
                              {item.paymentSummaryStatus.replaceAll('_', ' ')}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-medium text-[#26332F]">
                        {formatLkr(item.total)}
                      </td>
                      <td className="px-4 py-3 font-medium text-emerald-700">
                        {formatLkr(item.paid)}
                      </td>
                      <td className="px-4 py-3 font-bold text-[#123D35]">
                        {formatLkr(item.balance)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="h-2 w-24 overflow-hidden rounded-full bg-[#E8E2D6]">
                            <div
                              className="h-full rounded-full bg-[#123D35]"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="text-xs font-medium text-[#26332F]/70">{pct}%</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {(['CONFIRMED', 'CHECKED_IN', 'CHECKED_OUT', 'COMPLETED'].includes(item.status) ||
                          // A new room booking is PENDING until its first payment confirms it.
                          (item.status === 'PENDING' && item.reservationType === 'ROOM')) &&
                        Number(item.balance || 0) > 0 ? (
                          <button
                            type="button"
                            onClick={() => setPayTarget(item)}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#123D35] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#0E2F29]"
                          >
                            <CreditCard className="h-3.5 w-3.5 text-[#C5A46D]" />
                            Pay Now
                          </button>
                        ) : (
                          <span className="text-xs text-[#26332F]/50">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Payment History Section */}
      <div>
        <h2 className="font-serif text-lg font-bold text-[#123D35]">Payment Transactions</h2>
        {loading ? (
          <div className="mt-3 h-28 animate-pulse rounded-2xl bg-[#F7F4ED]" />
        ) : !result.payments.length ? (
          <div className="mt-3 rounded-xl border border-dashed border-[#E8E2D6] bg-[#F7F4ED]/50 p-6 text-center text-sm text-[#26332F]/70">
            <Receipt className="mx-auto h-8 w-8 text-[#C5A46D]" />
            <p className="mt-2">No payment transactions have been recorded yet.</p>
          </div>
        ) : (
          <div className="mt-3 space-y-3">
            {result.payments.map((payment) => {
              const ref =
                payment.roomBooking?.bookingReference ||
                payment.hallReservation?.reservationReference ||
                'Reservation payment';
              const subtitle = payment.roomBooking?.room
                ? `Room #${payment.roomBooking.room.roomNumber} · ${payment.roomBooking.room.title}`
                : payment.hallReservation?.hall?.name || '';
              const typeBadge =
                PAYMENT_TYPE_BADGES[payment.paymentType] ||
                'border-stone-200 bg-stone-100 text-stone-700';
              const statusBadge =
                PAYMENT_STATUS_BADGES[payment.paymentStatus] ||
                'border-stone-200 bg-stone-100 text-stone-700';

              return (
                <article
                  key={payment.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E8E2D6] bg-white p-4 shadow-sm"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-[#123D35]">{ref}</span>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${typeBadge}`}
                      >
                        {PAYMENT_TYPE_LABELS[payment.paymentType] || payment.paymentType}
                      </span>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${statusBadge}`}
                      >
                        {payment.paymentStatus}
                      </span>
                    </div>
                    {subtitle && (
                      <p className="mt-1 text-xs font-medium text-[#26332F]">{subtitle}</p>
                    )}
                    <p className="mt-1 text-xs text-[#26332F]/70">
                      Method: {PAYMENT_METHOD_LABELS[payment.paymentMethod] || payment.paymentMethod}{' '}
                      · Paid on {new Date(payment.paidAt).toLocaleDateString()}
                      {payment.referenceNo ? ` · Receipt: ${payment.referenceNo}` : ''}
                    </p>
                    {payment.notes && (
                      <p className="mt-1 text-xs text-[#26332F]/60">Notes: {payment.notes}</p>
                    )}
                  </div>
                  <div className="text-right">
                    <p
                      className={`text-base font-bold ${
                        payment.paymentType === 'REFUND' ? 'text-rose-700' : 'text-[#123D35]'
                      }`}
                    >
                      {payment.paymentType === 'REFUND' ? '-' : ''}
                      {formatLkr(payment.amount)}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
      {/* Online Payment Modal */}
      {payTarget && (
        <OnlinePaymentModal
          reservation={payTarget}
          onClose={() => setPayTarget(null)}
          onCompleted={() => {
            setNotice(`Online payment processed for ${payTarget.reference}.`);
            loadPayments();
          }}
        />
      )}
    </div>
  );
}
