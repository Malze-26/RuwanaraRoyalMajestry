import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Banknote,
  CheckCircle2,
  CreditCard,
  Printer,
  Receipt,
  RefreshCw,
  Search,
  Wallet,
} from 'lucide-react';
import { PAYMENT_SUMMARY_BADGES, formatLkr } from '../../api/bookingApi';
import paymentApi, {
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_BADGES,
  PAYMENT_TYPE_BADGES,
  PAYMENT_TYPE_LABELS,
} from '../../api/paymentApi';

const INITIAL_FORM = {
  targetType: 'ROOM',
  reservationId: '',
  amount: '',
  paymentType: 'DEPOSIT',
  paymentMethod: 'CASH',
  referenceNo: '',
  notes: '',
};

export default function ManagePayments() {
  const [payable, setPayable] = useState({ roomBookings: [], hallReservations: [] });
  const [payments, setPayments] = useState([]);
  const [form, setForm] = useState(INITIAL_FORM);

  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('');
  const [filterMethod, setFilterMethod] = useState('');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [receiptPayment, setReceiptPayment] = useState(null);

  const loadData = useCallback(async () => {
    setError('');
    setLoading(true);
    try {
      const params = {};
      if (filterType) params.paymentType = filterType;
      if (filterMethod) params.paymentMethod = filterMethod;
      if (search.trim()) params.search = search.trim();

      const [payableData, paymentList] = await Promise.all([
        paymentApi.getPayableReservations(),
        paymentApi.getAllPayments(params),
      ]);
      setPayable(payableData);
      setPayments(paymentList);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not load payment data.');
    } finally {
      setLoading(false);
    }
  }, [filterType, filterMethod, search]);

  useEffect(() => {
    loadData();
  }, [filterType, filterMethod]);

  const currentList = useMemo(() => {
    const raw =
      form.targetType === 'ROOM' ? payable.roomBookings : payable.hallReservations;
    if (form.paymentType === 'REFUND') {
      return raw.filter((item) => Number(item.paidAmount || 0) > 0);
    }
    return raw.filter(
      (item) =>
        !['CANCELLED', 'REJECTED'].includes(item.status) &&
        Number(item.remainingBalance || 0) > 0
    );
  }, [payable, form.targetType, form.paymentType]);

  const selectedReservation = useMemo(() => {
    return currentList.find((item) => String(item.id) === String(form.reservationId)) || null;
  }, [currentList, form.reservationId]);

  const stats = useMemo(() => {
    let collected = 0;
    let deposits = 0;
    let refunds = 0;
    for (const p of payments) {
      if (p.paymentStatus !== 'COMPLETED') continue;
      const amt = Number(p.amount || 0);
      if (p.paymentType === 'REFUND') {
        refunds += amt;
      } else {
        collected += amt;
        if (p.paymentType === 'DEPOSIT') deposits += amt;
      }
    }
    return {
      collected,
      deposits,
      refunds,
      net: Math.max(0, collected - refunds),
    };
  }, [payments]);

  function handleSelectReservation(reservationId) {
    const match = currentList.find((item) => String(item.id) === String(reservationId));
    setForm((prev) => ({
      ...prev,
      reservationId,
      amount:
        prev.paymentType === 'FULL' && match
          ? Number(match.remainingBalance || 0).toFixed(2)
          : prev.amount,
    }));
  }

  function handlePaymentTypeChange(nextType) {
    setForm((prev) => {
      const next = { ...prev, paymentType: nextType };
      if (nextType === 'FULL' && selectedReservation) {
        next.amount = Number(selectedReservation.remainingBalance || 0).toFixed(2);
      }
      return next;
    });
  }

  async function submit(event) {
    event.preventDefault();
    setError('');
    setSuccess('');
    if (!form.reservationId) {
      setError('Please select a booking or reservation.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...(form.targetType === 'ROOM'
          ? { roomBookingId: Number(form.reservationId) }
          : { hallReservationId: Number(form.reservationId) }),
        amount: form.amount,
        paymentType: form.paymentType,
        paymentMethod: form.paymentMethod,
        referenceNo: form.referenceNo.trim() || undefined,
        notes: form.notes.trim() || undefined,
      };
      await paymentApi.recordPayment(payload);
      setForm((prev) => ({ ...INITIAL_FORM, targetType: prev.targetType }));
      setSuccess(
        form.paymentType === 'REFUND'
          ? 'Refund recorded successfully.'
          : 'Payment recorded successfully.'
      );
      await loadData();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not record this payment.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#C5A46D]">
            Accounts &amp; Cashiering
          </p>
          <h1 className="mt-0.5 font-serif text-2xl font-bold text-[#123D35]">
            Payments &amp; Deposits Management
          </h1>
          <p className="mt-0.5 text-sm text-[#26332F]/75">
            Record deposits, partial settlements, full balances, and refunds for rooms &amp; halls.
          </p>
        </div>
        <button
          type="button"
          onClick={loadData}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#123D35] px-4 py-2 text-xs font-semibold text-[#F7F4ED] hover:bg-[#0E2F29] disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-[#E8E2D6] bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-[#26332F]/65">
            <span>Total Collected</span>
            <Banknote className="h-4 w-4 text-emerald-700" />
          </div>
          <p className="mt-1.5 text-xl font-bold text-[#123D35]">
            {formatLkr(stats.collected)}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E8E2D6] bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-[#26332F]/65">
            <span>Deposits Recorded</span>
            <Wallet className="h-4 w-4 text-sky-700" />
          </div>
          <p className="mt-1.5 text-xl font-bold text-[#123D35]">
            {formatLkr(stats.deposits)}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E8E2D6] bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-[#26332F]/65">
            <span>Refunds Issued</span>
            <Receipt className="h-4 w-4 text-rose-700" />
          </div>
          <p className="mt-1.5 text-xl font-bold text-rose-700">
            {formatLkr(stats.refunds)}
          </p>
        </div>
        <div className="rounded-2xl border border-[#C5A46D]/40 bg-[#123D35] p-4 text-white shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-white/75">
            <span>Net Revenue</span>
            <CreditCard className="h-4 w-4 text-[#C5A46D]" />
          </div>
          <p className="mt-1.5 text-xl font-bold text-[#C5A46D]">{formatLkr(stats.net)}</p>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {error}
        </div>
      )}

      {success && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {/* Main Split: Record Form + Selected Reservation Summary */}
      <div className="grid gap-6 lg:grid-cols-12">
        <form
          onSubmit={submit}
          className="space-y-4 rounded-2xl border border-[#E8E2D6] bg-white p-6 shadow-sm lg:col-span-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E8E2D6] pb-3">
            <h2 className="font-serif text-lg font-bold text-[#123D35]">
              Record New Transaction
            </h2>
            <div className="inline-flex rounded-xl bg-[#F7F4ED] p-1 text-xs font-semibold">
              {[
                { id: 'ROOM', label: 'Room Booking' },
                { id: 'HALL', label: 'Hall Reservation' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      targetType: t.id,
                      reservationId: '',
                      amount: '',
                    }))
                  }
                  className={`rounded-lg px-3 py-1 transition ${
                    form.targetType === t.id
                      ? 'bg-[#123D35] text-white shadow-sm'
                      : 'text-[#26332F]/75 hover:text-[#123D35]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <label className="block text-xs font-semibold text-[#26332F]/80">
            Select {form.targetType === 'ROOM' ? 'Room Booking' : 'Hall Reservation'} *
            <select
              required
              value={form.reservationId}
              onChange={(e) => handleSelectReservation(e.target.value)}
              className="mt-1 block w-full rounded-xl border border-[#E8E2D6] bg-[#F7F4ED]/50 px-3 py-2 text-sm focus:border-[#123D35] focus:bg-white focus:outline-none"
            >
              <option value="">
                {currentList.length
                  ? 'Select a reservation with balance...'
                  : 'No eligible reservations available'}
              </option>
              {currentList.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.reference} · {item.customerName} · Bal: {formatLkr(item.remainingBalance)}
                </option>
              ))}
            </select>
          </label>

          <div className="grid gap-4 sm:grid-cols-3">
            <label className="block text-xs font-semibold text-[#26332F]/80">
              Payment Type
              <select
                value={form.paymentType}
                onChange={(e) => handlePaymentTypeChange(e.target.value)}
                className="mt-1 block w-full rounded-xl border border-[#E8E2D6] bg-[#F7F4ED]/50 px-3 py-2 text-sm focus:border-[#123D35] focus:bg-white focus:outline-none"
              >
                <option value="DEPOSIT">Deposit</option>
                <option value="PARTIAL">Partial</option>
                <option value="FULL">Full Settlement</option>
                <option value="REFUND">Refund</option>
              </select>
            </label>

            <label className="block text-xs font-semibold text-[#26332F]/80">
              Method
              <select
                value={form.paymentMethod}
                onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}
                className="mt-1 block w-full rounded-xl border border-[#E8E2D6] bg-[#F7F4ED]/50 px-3 py-2 text-sm focus:border-[#123D35] focus:bg-white focus:outline-none"
              >
                <option value="CASH">Cash</option>
                <option value="CARD">Card</option>
                <option value="BANK_TRANSFER">Bank Transfer</option>
                <option value="ONLINE">Online</option>
              </select>
            </label>

            <label className="block text-xs font-semibold text-[#26332F]/80">
              Amount (LKR) *
              <input
                required
                min="0.01"
                step="0.01"
                type="number"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                placeholder="0.00"
                className="mt-1 block w-full rounded-xl border border-[#E8E2D6] bg-[#F7F4ED]/50 px-3 py-2 text-sm focus:border-[#123D35] focus:bg-white focus:outline-none"
              />
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-xs font-semibold text-[#26332F]/80">
              Receipt / Slip Reference (Optional)
              <input
                maxLength="80"
                value={form.referenceNo}
                onChange={(e) => setForm({ ...form, referenceNo: e.target.value })}
                placeholder="e.g. SLIP-2026-0041"
                className="mt-1 block w-full rounded-xl border border-[#E8E2D6] bg-[#F7F4ED]/50 px-3 py-2 text-sm focus:border-[#123D35] focus:bg-white focus:outline-none"
              />
            </label>

            <label className="block text-xs font-semibold text-[#26332F]/80">
              Notes (Optional)
              <input
                maxLength="2000"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Advance deposit at reception..."
                className="mt-1 block w-full rounded-xl border border-[#E8E2D6] bg-[#F7F4ED]/50 px-3 py-2 text-sm focus:border-[#123D35] focus:bg-white focus:outline-none"
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={saving || !form.reservationId}
            className="inline-flex items-center gap-2 rounded-xl bg-[#123D35] px-5 py-2.5 text-sm font-semibold text-[#F7F4ED] transition hover:bg-[#0E2F29] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <CreditCard className="h-4 w-4 text-[#C5A46D]" />
            {saving
              ? 'Recording...'
              : form.paymentType === 'REFUND'
              ? 'Record Refund'
              : 'Record Payment'}
          </button>
        </form>

        {/* Live Reservation Balance Card */}
        <div className="rounded-2xl border border-[#E8E2D6] bg-white p-6 shadow-sm lg:col-span-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#C5A46D]">
            Selected Reservation Summary
          </p>
          {!selectedReservation ? (
            <div className="mt-6 rounded-xl border border-dashed border-[#E8E2D6] bg-[#F7F4ED]/50 p-6 text-center text-sm text-[#26332F]/65">
              Select a reservation on the left to inspect its billing breakdown, paid total, and
              remaining balance.
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-mono text-xs font-bold text-[#123D35]">
                    {selectedReservation.reference}
                  </span>
                  <h3 className="mt-0.5 font-serif text-lg font-bold text-[#123D35]">
                    {selectedReservation.title}
                  </h3>
                  <p className="text-xs text-[#26332F]/75">
                    {selectedReservation.customerName} ({selectedReservation.customerEmail})
                  </p>
                </div>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                    PAYMENT_SUMMARY_BADGES[selectedReservation.paymentSummaryStatus] ||
                    'border-stone-200 bg-stone-100'
                  }`}
                >
                  {selectedReservation.paymentSummaryStatus.replaceAll('_', ' ')}
                </span>
              </div>

              <div className="space-y-2 rounded-xl border border-[#E8E2D6] bg-[#F7F4ED]/70 p-4 text-sm">
                <div className="flex justify-between text-[#26332F]/75">
                  <span>Reservation Total</span>
                  <span className="font-semibold text-[#26332F]">
                    {formatLkr(selectedReservation.totalPrice)}
                  </span>
                </div>
                <div className="flex justify-between text-emerald-700">
                  <span>Paid So Far</span>
                  <span className="font-semibold">
                    {formatLkr(selectedReservation.paidAmount)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-[#E8E2D6] pt-2 text-base font-bold text-[#123D35]">
                  <span>Remaining Balance</span>
                  <span>{formatLkr(selectedReservation.remainingBalance)}</span>
                </div>
              </div>

              {Number(selectedReservation.remainingBalance) > 0 &&
                form.paymentType !== 'REFUND' && (
                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        paymentType: 'FULL',
                        amount: Number(selectedReservation.remainingBalance).toFixed(2),
                      }))
                    }
                    className="w-full rounded-xl border border-[#123D35] bg-[#123D35]/5 px-4 py-2 text-xs font-semibold text-[#123D35] hover:bg-[#123D35]/10"
                  >
                    Fill Full Remaining Balance ({formatLkr(selectedReservation.remainingBalance)})
                  </button>
                )}
            </div>
          )}
        </div>
      </div>

      {/* Transactions Ledger */}
      <div className="rounded-2xl border border-[#E8E2D6] bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E8E2D6] pb-4">
          <h2 className="font-serif text-lg font-bold text-[#123D35]">
            Transactions Ledger ({payments.length})
          </h2>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              loadData();
            }}
            className="flex flex-wrap items-center gap-2"
          >
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-[#26332F]/45" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search guest, ref, slip..."
                className="rounded-xl border border-[#E8E2D6] bg-[#F7F4ED]/50 py-1.5 pl-8 pr-3 text-xs focus:border-[#123D35] focus:bg-white focus:outline-none"
              />
            </div>

            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="rounded-xl border border-[#E8E2D6] bg-[#F7F4ED]/50 px-3 py-1.5 text-xs"
            >
              <option value="">All Types</option>
              <option value="DEPOSIT">Deposit</option>
              <option value="PARTIAL">Partial</option>
              <option value="FULL">Full</option>
              <option value="REFUND">Refund</option>
            </select>

            <select
              value={filterMethod}
              onChange={(e) => setFilterMethod(e.target.value)}
              className="rounded-xl border border-[#E8E2D6] bg-[#F7F4ED]/50 px-3 py-1.5 text-xs"
            >
              <option value="">All Methods</option>
              <option value="CASH">Cash</option>
              <option value="CARD">Card</option>
              <option value="BANK_TRANSFER">Bank Transfer</option>
              <option value="ONLINE">Online</option>
            </select>

            <button
              type="submit"
              className="rounded-xl bg-[#123D35] px-3 py-1.5 text-xs font-semibold text-white"
            >
              Search
            </button>
          </form>
        </div>

        <div className="mt-4 overflow-x-auto">
          {loading ? (
            <p className="py-6 text-center text-sm text-[#26332F]/60">Loading transactions...</p>
          ) : !payments.length ? (
            <p className="py-8 text-center text-sm text-[#26332F]/60">
              No payment transactions match your filters.
            </p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F7F4ED] text-xs uppercase tracking-wider text-[#26332F]/70">
                <tr>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Reservation &amp; Guest</th>
                  <th className="px-4 py-3">Type &amp; Method</th>
                  <th className="px-4 py-3">Receipt / Recorded By</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                  <th className="px-4 py-3 text-right">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E2D6]">
                {payments.map((payment) => {
                  const ref =
                    payment.roomBooking?.bookingReference ||
                    payment.hallReservation?.reservationReference ||
                    '—';
                  const typeCls =
                    PAYMENT_TYPE_BADGES[payment.paymentType] || 'border-stone-200 bg-stone-100';
                  const statusCls =
                    PAYMENT_STATUS_BADGES[payment.paymentStatus] ||
                    'border-stone-200 bg-stone-100';

                  return (
                    <tr key={payment.id} className="hover:bg-[#F7F4ED]/40">
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-[#26332F]/75">
                        {new Date(payment.paidAt).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-mono text-xs font-bold text-[#123D35]">{ref}</div>
                        <div className="text-xs text-[#26332F]">
                          {payment.customer?.firstName} {payment.customer?.lastName}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${typeCls}`}
                          >
                            {PAYMENT_TYPE_LABELS[payment.paymentType] || payment.paymentType}
                          </span>
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${statusCls}`}
                          >
                            {payment.paymentStatus}
                          </span>
                        </div>
                        <div className="mt-1 text-xs text-[#26332F]/70">
                          {PAYMENT_METHOD_LABELS[payment.paymentMethod] || payment.paymentMethod}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-[#26332F]/75">
                        <div>{payment.referenceNo || 'No ref #'}</div>
                        <div className="text-[11px] text-[#26332F]/55">
                          {payment.recordedBy?.email || 'Staff'}
                        </div>
                      </td>
                      <td
                        className={`whitespace-nowrap px-4 py-3 text-right font-bold ${
                          payment.paymentType === 'REFUND' ? 'text-rose-700' : 'text-[#123D35]'
                        }`}
                      >
                        {payment.paymentType === 'REFUND' ? '-' : ''}
                        {formatLkr(payment.amount)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => setReceiptPayment(payment)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#E8E2D6] px-2.5 py-1 text-xs font-semibold text-[#123D35] hover:bg-[#F7F4ED]"
                        >
                          <Printer className="h-3.5 w-3.5" />
                          View
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Receipt Preview Modal */}
      {receiptPayment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#26332F]/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-[#E8E2D6] bg-white p-6 shadow-xl">
            <div className="border-b border-[#E8E2D6] pb-4 text-center">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C5A46D]">
                Ruwanara Royal Majestry
              </p>
              <h2 className="mt-1 font-serif text-xl font-bold text-[#123D35]">
                Official Payment Receipt
              </h2>
              <p className="mt-0.5 text-xs text-[#26332F]/60">
                Transaction #{receiptPayment.id} ·{' '}
                {new Date(receiptPayment.paidAt).toLocaleString()}
              </p>
            </div>

            <div className="mt-4 space-y-2.5 text-sm">
              <div className="flex justify-between">
                <span className="text-[#26332F]/70">Guest</span>
                <span className="font-semibold text-[#26332F]">
                  {receiptPayment.customer?.firstName} {receiptPayment.customer?.lastName}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#26332F]/70">Reservation Ref</span>
                <span className="font-mono font-bold text-[#123D35]">
                  {receiptPayment.roomBooking?.bookingReference ||
                    receiptPayment.hallReservation?.reservationReference}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#26332F]/70">Payment Type</span>
                <span className="font-semibold">
                  {PAYMENT_TYPE_LABELS[receiptPayment.paymentType] || receiptPayment.paymentType}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#26332F]/70">Method</span>
                <span className="font-semibold">
                  {PAYMENT_METHOD_LABELS[receiptPayment.paymentMethod] ||
                    receiptPayment.paymentMethod}
                </span>
              </div>
              {receiptPayment.referenceNo && (
                <div className="flex justify-between">
                  <span className="text-[#26332F]/70">Slip / Ref #</span>
                  <span className="font-mono text-xs">{receiptPayment.referenceNo}</span>
                </div>
              )}
              {receiptPayment.notes && (
                <div className="rounded-xl bg-[#F7F4ED] p-3 text-xs text-[#26332F]/80">
                  <strong>Notes:</strong> {receiptPayment.notes}
                </div>
              )}
              <div className="flex justify-between border-t border-[#E8E2D6] pt-3 text-base font-bold text-[#123D35]">
                <span>Amount {receiptPayment.paymentType === 'REFUND' ? 'Refunded' : 'Paid'}</span>
                <span>{formatLkr(receiptPayment.amount)}</span>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E8E2D6] px-4 py-2 text-xs font-semibold text-[#123D35] hover:bg-[#F7F4ED]"
              >
                <Printer className="h-3.5 w-3.5" />
                Print
              </button>
              <button
                type="button"
                onClick={() => setReceiptPayment(null)}
                className="rounded-xl bg-[#123D35] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0E2F29]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
