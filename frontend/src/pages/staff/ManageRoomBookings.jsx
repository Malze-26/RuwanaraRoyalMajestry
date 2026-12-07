import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  DoorOpen,
  KeyRound,
  LogOut as CheckOutIcon,
  RefreshCw,
  Search,
  Users,
  XCircle,
} from 'lucide-react';
import bookingApi, {
  BOOKING_STATUS_BADGES,
  PAYMENT_SUMMARY_BADGES,
  calculateNights,
  formatLkr,
  formatUtcDate,
  toIsoDateOnly,
  todayIsoUtc,
} from '../../api/bookingApi';
import paymentApi from '../../api/paymentApi';
import { useAuth } from '../../hooks/useAuth';
import { hasStaffPermission } from '../../routes/RoleGuard';

const STATUSES = ['', 'PENDING', 'CONFIRMED', 'CHECKED_IN', 'CHECKED_OUT', 'REJECTED', 'CANCELLED'];

const REJECT_PRESETS = [
  'Room is unavailable due to an overlapping confirmed booking.',
  'Room temporarily closed for scheduled maintenance.',
  'Requested guest count exceeds room safety capacity.',
];

export default function ManageRoomBookings() {
  const { user } = useAuth();
  const canRecordPayments = hasStaffPermission(user, 'recordPayments');

  const [bookings, setBookings] = useState([]);
  const [status, setStatus] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [search, setSearch] = useState('');

  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Reject Modal
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejecting, setRejecting] = useState(false);

  // Assign Room Modal
  const [assignTarget, setAssignTarget] = useState(null);
  const [assignableRooms, setAssignableRooms] = useState([]);
  const [loadingRooms, setLoadingRooms] = useState(false);
  const [selectedRoomId, setSelectedRoomId] = useState('');
  const [assignNotes, setAssignNotes] = useState('');
  const [assigning, setAssigning] = useState(false);

  // Quick Payment Modal
  const [payTarget, setPayTarget] = useState(null);
  const [payForm, setPayForm] = useState({
    amount: '',
    paymentType: 'DEPOSIT',
    paymentMethod: 'CASH',
    referenceNo: '',
    notes: '',
  });
  const [recordingPay, setRecordingPay] = useState(false);

  const loadBookings = useCallback(async () => {
    setError('');
    setLoading(true);
    try {
      const params = {};
      if (status) params.status = status;
      if (fromDate) params.from = fromDate;
      if (toDate) params.to = toDate;
      if (search.trim()) params.search = search.trim();
      const list = await bookingApi.getAllBookings(params);
      setBookings(list);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not load room bookings.');
    } finally {
      setLoading(false);
    }
  }, [status, fromDate, toDate, search]);

  useEffect(() => {
    loadBookings();
  }, [status, fromDate, toDate]);

  const kpis = useMemo(() => {
    return {
      pending: bookings.filter((b) => b.status === 'PENDING').length,
      confirmed: bookings.filter((b) => b.status === 'CONFIRMED').length,
      checkedIn: bookings.filter((b) => b.status === 'CHECKED_IN').length,
      checkedOut: bookings.filter((b) => b.status === 'CHECKED_OUT').length,
    };
  }, [bookings]);

  async function handleConfirm(booking) {
    setError('');
    setNotice('');
    setBusyId(booking.id);
    try {
      await bookingApi.confirmBooking(booking.id);
      setNotice(`Booking ${booking.bookingReference} confirmed successfully.`);
      await loadBookings();
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          'Could not confirm this booking due to an availability conflict.'
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleRejectSubmit(e) {
    e.preventDefault();
    if (!rejectTarget || !rejectReason.trim()) return;
    setRejecting(true);
    setError('');
    setNotice('');
    try {
      await bookingApi.rejectBooking(rejectTarget.id, rejectReason.trim());
      setNotice(`Booking ${rejectTarget.bookingReference} has been rejected.`);
      setRejectTarget(null);
      setRejectReason('');
      await loadBookings();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not reject this booking.');
    } finally {
      setRejecting(false);
    }
  }

  async function openAssignModal(booking) {
    setAssignTarget(booking);
    setSelectedRoomId(String(booking.room?.id || booking.roomId));
    setAssignNotes('');
    setLoadingRooms(true);
    setError('');
    try {
      const rooms = await bookingApi.getAssignableRooms(booking.id);
      setAssignableRooms(rooms);
    } catch {
      setAssignableRooms([]);
    } finally {
      setLoadingRooms(false);
    }
  }

  async function handleAssignSubmit(e) {
    e.preventDefault();
    if (!assignTarget) return;
    setAssigning(true);
    setError('');
    setNotice('');
    try {
      await bookingApi.assignRoom({
        roomBookingId: assignTarget.id,
        roomId: selectedRoomId ? Number(selectedRoomId) : undefined,
        notes: assignNotes.trim() || undefined,
      });
      setNotice(`Room assigned to booking ${assignTarget.bookingReference}.`);
      setAssignTarget(null);
      await loadBookings();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not assign room.');
    } finally {
      setAssigning(false);
    }
  }

  async function handleCheckInOut(action, booking) {
    setError('');
    setNotice('');
    setBusyId(booking.id);
    try {
      if (action === 'check-in') {
        await bookingApi.checkIn(booking.assignment.id);
        setNotice(`Guest checked in for ${booking.bookingReference}.`);
      } else {
        await bookingApi.checkOut(booking.assignment.id);
        setNotice(`Guest checked out for ${booking.bookingReference}.`);
      }
      await loadBookings();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not update stay status.');
    } finally {
      setBusyId(null);
    }
  }

  function openPayModal(booking) {
    const remaining = Number(booking.remainingBalance ?? booking.totalPrice ?? 0);
    setPayTarget(booking);
    setPayForm({
      amount: remaining > 0 ? remaining.toFixed(2) : '',
      paymentType: Number(booking.paidAmount || 0) === 0 ? 'DEPOSIT' : 'FULL',
      paymentMethod: 'CASH',
      referenceNo: '',
      notes: '',
    });
  }

  async function handlePaySubmit(e) {
    e.preventDefault();
    if (!payTarget) return;
    setRecordingPay(true);
    setError('');
    setNotice('');
    try {
      await paymentApi.recordPayment({
        roomBookingId: payTarget.id,
        amount: payForm.amount,
        paymentType: payForm.paymentType,
        paymentMethod: payForm.paymentMethod,
        referenceNo: payForm.referenceNo.trim() || undefined,
        notes: payForm.notes.trim() || undefined,
      });
      setNotice(`Payment recorded for ${payTarget.bookingReference}.`);
      setPayTarget(null);
      await loadBookings();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not record payment.');
    } finally {
      setRecordingPay(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#C5A46D]">
            Front Desk &amp; Reservations
          </p>
          <h1 className="mt-0.5 font-serif text-2xl font-bold text-[#123D35]">
            Manage Room Bookings
          </h1>
          <p className="mt-0.5 text-sm text-[#26332F]/75">
            Verify availability, confirm or reject requests, assign rooms, and track check-ins.
          </p>
        </div>
        <button
          type="button"
          onClick={loadBookings}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#123D35] px-4 py-2 text-xs font-semibold text-[#F7F4ED] hover:bg-[#0E2F29] disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4">
          <p className="text-xs font-semibold text-amber-800">Pending Review</p>
          <p className="mt-1 text-2xl font-bold text-amber-900">{kpis.pending}</p>
        </div>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
          <p className="text-xs font-semibold text-emerald-800">Confirmed</p>
          <p className="mt-1 text-2xl font-bold text-emerald-900">{kpis.confirmed}</p>
        </div>
        <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-4">
          <p className="text-xs font-semibold text-sky-800">Checked In</p>
          <p className="mt-1 text-2xl font-bold text-sky-900">{kpis.checkedIn}</p>
        </div>
        <div className="rounded-xl border border-[#E8E2D6] bg-white p-4">
          <p className="text-xs font-semibold text-[#26332F]/65">Checked Out</p>
          <p className="mt-1 text-2xl font-bold text-[#123D35]">{kpis.checkedOut}</p>
        </div>
      </div>

      {/* Filters */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          loadBookings();
        }}
        className="grid gap-3 rounded-2xl border border-[#E8E2D6] bg-white p-4 shadow-sm md:grid-cols-5"
      >
        <div className="md:col-span-2">
          <label className="block text-[11px] font-semibold uppercase text-[#26332F]/65">
            Search Reference / Guest / Room
          </label>
          <div className="relative mt-1">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#26332F]/45" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="e.g. RR-..., Kasun, 101"
              className="w-full rounded-xl border border-[#E8E2D6] bg-[#F7F4ED]/50 py-2 pl-9 pr-3 text-sm focus:border-[#123D35] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-semibold uppercase text-[#26332F]/65">
            Status
          </label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="mt-1 w-full rounded-xl border border-[#E8E2D6] bg-[#F7F4ED]/50 px-3 py-2 text-sm focus:border-[#123D35] focus:bg-white focus:outline-none"
          >
            {STATUSES.map((item) => (
              <option key={item || 'ALL'} value={item}>
                {item ? item.replaceAll('_', ' ') : 'All Statuses'}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold uppercase text-[#26332F]/65">
            Check-in From
          </label>
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="mt-1 w-full rounded-xl border border-[#E8E2D6] bg-[#F7F4ED]/50 px-3 py-2 text-sm focus:border-[#123D35] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex items-end gap-2">
          <div className="flex-1">
            <label className="block text-[11px] font-semibold uppercase text-[#26332F]/65">
              To
            </label>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#E8E2D6] bg-[#F7F4ED]/50 px-3 py-2 text-sm focus:border-[#123D35] focus:bg-white focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl bg-[#123D35] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0E2F29]"
          >
            Go
          </button>
          {(status || fromDate || toDate || search) && (
            <button
              type="button"
              onClick={() => {
                setStatus('');
                setFromDate('');
                setToDate('');
                setSearch('');
              }}
              className="rounded-xl border border-[#E8E2D6] px-2.5 py-2 text-xs font-medium text-[#26332F] hover:bg-[#F7F4ED]"
            >
              Reset
            </button>
          )}
        </div>
      </form>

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

      {/* Bookings List */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-36 animate-pulse rounded-2xl border border-[#E8E2D6] bg-white" />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="rounded-2xl border border-[#E8E2D6] bg-white p-10 text-center text-sm text-[#26332F]/70">
          No room bookings match the selected filters.
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const nights = booking.nights || calculateNights(booking.checkInDate, booking.checkOutDate);
            const statusCls =
              BOOKING_STATUS_BADGES[booking.status] ||
              'border-stone-200 bg-stone-100 text-stone-700';
            const payCls =
              PAYMENT_SUMMARY_BADGES[booking.paymentSummaryStatus] ||
              'border-stone-200 bg-stone-100 text-stone-700';
            const balanceNum = Number(booking.remainingBalance ?? booking.totalPrice ?? 0);
            const isBusy = busyId === booking.id;
            const todayDate = todayIsoUtc();
            const checkInDay = toIsoDateOnly(booking.checkInDate);
            const checkOutDay = toIsoDateOnly(booking.checkOutDate);
            const isWithinStayPeriod = Boolean(
              checkInDay && checkOutDay && todayDate >= checkInDay && todayDate <= checkOutDay
            );

            return (
              <article
                key={booking.id}
                className="overflow-hidden rounded-2xl border border-[#E8E2D6] bg-white shadow-sm transition hover:border-[#C5A46D]"
              >
                <div className="flex flex-col justify-between gap-4 p-5 lg:flex-row lg:items-start">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-[#F7F4ED] px-2.5 py-0.5 font-mono text-xs font-bold text-[#123D35]">
                        {booking.bookingReference}
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusCls}`}
                      >
                        {booking.status.replaceAll('_', ' ')}
                      </span>
                      {booking.paymentSummaryStatus && (
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${payCls}`}
                        >
                          {booking.paymentSummaryStatus.replaceAll('_', ' ')}
                        </span>
                      )}
                    </div>

                    <h2 className="font-serif text-lg font-bold text-[#123D35]">
                      Room #{booking.room?.roomNumber} · {booking.room?.title}
                      <span className="ml-2 text-xs font-sans font-medium text-[#26332F]/60">
                        ({booking.room?.category})
                      </span>
                    </h2>

                    <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-[#26332F]/80">
                      <span>
                        <strong>Guest:</strong> {booking.customer?.firstName}{' '}
                        {booking.customer?.lastName} ({booking.customer?.user?.email})
                        {booking.customer?.phone ? ` · ${booking.customer.phone}` : ''}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-[#26332F]/75">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5 text-[#C5A46D]" />
                        {formatUtcDate(booking.checkInDate)} →{' '}
                        {formatUtcDate(booking.checkOutDate)} ({nights}{' '}
                        {nights === 1 ? 'night' : 'nights'})
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3.5 w-3.5 text-[#C5A46D]" />
                        {booking.guestCount} Guest(s)
                      </span>
                    </div>

                    {booking.assignment && (
                      <div className="inline-flex flex-wrap items-center gap-2 rounded-lg border border-sky-200 bg-sky-50 px-3 py-1 text-xs text-sky-900">
                        <KeyRound className="h-3.5 w-3.5 text-sky-700" />
                        <span>
                          Assigned Room #{booking.assignment.room?.roomNumber || booking.room?.roomNumber}
                        </span>
                        {booking.assignment.checkedInAt && (
                          <span>
                            · In: {new Date(booking.assignment.checkedInAt).toLocaleString()}
                          </span>
                        )}
                        {booking.assignment.checkedOutAt && (
                          <span>
                            · Out: {new Date(booking.assignment.checkedOutAt).toLocaleString()}
                          </span>
                        )}
                        {booking.assignment.notes && (
                          <span>· Note: {booking.assignment.notes}</span>
                        )}
                      </div>
                    )}

                    {booking.specialRequests && (
                      <p className="rounded-lg bg-[#F7F4ED] px-3 py-2 text-xs text-[#26332F]/80">
                        <strong>Guest Request:</strong> {booking.specialRequests}
                      </p>
                    )}

                    {booking.rejectionReason && (
                      <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">
                        <strong>Rejection Reason:</strong> {booking.rejectionReason}
                      </p>
                    )}
                  </div>

                  {/* Financial Summary */}
                  <div className="shrink-0 rounded-xl border border-[#E8E2D6] bg-[#F7F4ED]/70 p-4 text-xs lg:min-w-[210px] lg:text-right">
                    <p className="text-[#26332F]/65">Booking Total</p>
                    <p className="text-base font-bold text-[#123D35]">
                      {formatLkr(booking.totalPrice)}
                    </p>
                    {Number(booking.discountAmount || 0) > 0 && (
                      <p className="text-[11px] text-emerald-700">
                        Promo {booking.offer?.promoCode || ''}: -{formatLkr(booking.discountAmount)}
                      </p>
                    )}
                    <div className="mt-2 border-t border-[#E8E2D6] pt-2">
                      <p className="text-emerald-700">
                        Paid: <strong>{formatLkr(booking.paidAmount || 0)}</strong>
                      </p>
                      <p className="text-[#123D35]">
                        Balance: <strong>{formatLkr(balanceNum)}</strong>
                      </p>
                    </div>
                  </div>
                </div>

                {/* Action Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E8E2D6] bg-[#F7F4ED]/40 px-5 py-3">
                  <span className="inline-flex items-center gap-1 text-[11px] text-[#26332F]/60">
                    <Clock className="h-3 w-3" />
                    Submitted {new Date(booking.createdAt).toLocaleString()}
                  </span>

                  <div className="flex flex-wrap gap-2">
                    {booking.status === 'PENDING' && (
                      <>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleConfirm(booking)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#123D35] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0E2F29] disabled:opacity-60"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 text-[#C5A46D]" />
                          {isBusy ? 'Confirming...' : 'Verify & Confirm'}
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => {
                            setRejectTarget(booking);
                            setRejectReason('');
                          }}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-rose-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Reject
                        </button>
                      </>
                    )}

                    {booking.status === 'CONFIRMED' && !booking.assignment && (
                      <button
                        type="button"
                        onClick={() => openAssignModal(booking)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#123D35] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0E2F29]"
                      >
                        <KeyRound className="h-3.5 w-3.5 text-[#C5A46D]" />
                        Assign Room
                      </button>
                    )}

                    {booking.status === 'CONFIRMED' &&
                      booking.assignment &&
                      !booking.assignment.checkedInAt && (
                        <button
                          type="button"
                          disabled={isBusy || !isWithinStayPeriod}
                          title={
                            !isWithinStayPeriod
                              ? `Check-in is only allowed within stay period (${checkInDay} to ${checkOutDay})`
                              : ''
                          }
                          onClick={() => handleCheckInOut('check-in', booking)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-sky-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-sky-800 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <DoorOpen className="h-3.5 w-3.5" />
                          {isBusy
                            ? 'Updating...'
                            : !isWithinStayPeriod && todayDate < checkInDay
                              ? `Check-in Opens ${formatUtcDate(booking.checkInDate)}`
                              : 'Check In Guest'}
                        </button>
                      )}

                    {booking.status === 'CHECKED_IN' &&
                      booking.assignment &&
                      !booking.assignment.checkedOutAt && (
                        <button
                          type="button"
                          disabled={isBusy || !isWithinStayPeriod}
                          title={
                            !isWithinStayPeriod
                              ? `Check-out is only allowed within stay period (${checkInDay} to ${checkOutDay})`
                              : ''
                          }
                          onClick={() => handleCheckInOut('check-out', booking)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-stone-800 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-stone-900 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <CheckOutIcon className="h-3.5 w-3.5" />
                          {isBusy ? 'Updating...' : 'Check Out Guest'}
                        </button>
                      )}

                    {canRecordPayments &&
                      ['CONFIRMED', 'CHECKED_IN', 'CHECKED_OUT'].includes(booking.status) &&
                      balanceNum > 0 && (
                        <button
                          type="button"
                          onClick={() => openPayModal(booking)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-[#C5A46D] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#123D35] hover:bg-[#F7F4ED]"
                        >
                          <CreditCard className="h-3.5 w-3.5 text-[#C5A46D]" />
                          Record Payment
                        </button>
                      )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Reject Booking Modal */}
      {rejectTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#26332F]/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-[#E8E2D6] bg-white p-6 shadow-xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-rose-700">
              Reject Booking Request
            </p>
            <h2 className="mt-1 font-serif text-xl font-bold text-[#123D35]">
              {rejectTarget.bookingReference}
            </h2>
            <p className="mt-0.5 text-xs text-[#26332F]/70">
              {rejectTarget.customer?.firstName} {rejectTarget.customer?.lastName} · Room #
              {rejectTarget.room?.roomNumber}
            </p>

            <form onSubmit={handleRejectSubmit} className="mt-4 space-y-3">
              <div>
                <p className="mb-1.5 text-xs font-semibold text-[#26332F]/75">Quick Reasons</p>
                <div className="flex flex-wrap gap-1.5">
                  {REJECT_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setRejectReason(preset)}
                      className="rounded-lg border border-[#E8E2D6] bg-[#F7F4ED] px-2.5 py-1 text-left text-[11px] text-[#26332F] hover:border-[#C5A46D]"
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              <label className="block text-xs font-semibold text-[#26332F]/80">
                Rejection Reason (sent to customer) *
                <textarea
                  required
                  rows="3"
                  maxLength="2000"
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Provide a clear reason for rejecting this request..."
                  className="mt-1 w-full rounded-xl border border-[#E8E2D6] px-3 py-2 text-sm"
                />
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setRejectTarget(null)}
                  className="rounded-xl border border-[#E8E2D6] px-4 py-2 text-xs font-semibold text-[#26332F]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={rejecting || !rejectReason.trim()}
                  className="rounded-xl bg-rose-700 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-800 disabled:opacity-60"
                >
                  {rejecting ? 'Rejecting...' : 'Confirm Rejection'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Assign Room Modal */}
      {assignTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#26332F]/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-[#E8E2D6] bg-white p-6 shadow-xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#C5A46D]">
              Room Assignment
            </p>
            <h2 className="mt-1 font-serif text-xl font-bold text-[#123D35]">
              {assignTarget.bookingReference}
            </h2>
            <p className="mt-0.5 text-xs text-[#26332F]/70">
              {assignTarget.customer?.firstName} {assignTarget.customer?.lastName} ·{' '}
              {formatUtcDate(assignTarget.checkInDate)} → {formatUtcDate(assignTarget.checkOutDate)}
            </p>

            <form onSubmit={handleAssignSubmit} className="mt-4 space-y-4">
              <label className="block text-xs font-semibold text-[#26332F]/80">
                Select Available Room
                {loadingRooms ? (
                  <p className="mt-2 text-xs text-[#26332F]/60">Checking available rooms...</p>
                ) : (
                  <select
                    required
                    value={selectedRoomId}
                    onChange={(e) => setSelectedRoomId(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[#E8E2D6] px-3 py-2 text-sm"
                  >
                    {assignableRooms.length > 0 ? (
                      assignableRooms.map((r) => (
                        <option key={r.id} value={r.id}>
                          #{r.roomNumber} · {r.title} ({r.category}, cap {r.capacity})
                          {r.isBookedRoom ? ' — Requested Room' : ''}
                        </option>
                      ))
                    ) : (
                      <option value={assignTarget.room?.id || assignTarget.roomId}>
                        #{assignTarget.room?.roomNumber} · {assignTarget.room?.title}
                      </option>
                    )}
                  </select>
                )}
              </label>

              <label className="block text-xs font-semibold text-[#26332F]/80">
                Front Desk Notes (Optional)
                <textarea
                  rows="2"
                  maxLength="2000"
                  value={assignNotes}
                  onChange={(e) => setAssignNotes(e.target.value)}
                  placeholder="Key card # issued, early arrival note, welcome amenity..."
                  className="mt-1 w-full rounded-xl border border-[#E8E2D6] px-3 py-2 text-sm"
                />
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAssignTarget(null)}
                  className="rounded-xl border border-[#E8E2D6] px-4 py-2 text-xs font-semibold text-[#26332F]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={assigning}
                  className="rounded-xl bg-[#123D35] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0E2F29] disabled:opacity-60"
                >
                  {assigning ? 'Assigning...' : 'Confirm Assignment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Quick Record Payment Modal */}
      {payTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#26332F]/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-[#E8E2D6] bg-white p-6 shadow-xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#C5A46D]">
              Record Room Payment
            </p>
            <h2 className="mt-1 font-serif text-xl font-bold text-[#123D35]">
              {payTarget.bookingReference}
            </h2>
            <p className="mt-0.5 text-xs text-[#26332F]/70">
              Remaining Balance:{' '}
              <strong className="text-[#123D35]">
                {formatLkr(payTarget.remainingBalance ?? payTarget.totalPrice)}
              </strong>
            </p>

            <form onSubmit={handlePaySubmit} className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <label className="text-xs font-semibold text-[#26332F]/80">
                  Payment Type
                  <select
                    value={payForm.paymentType}
                    onChange={(e) => {
                      const nextType = e.target.value;
                      const bal = Number(payTarget.remainingBalance ?? payTarget.totalPrice ?? 0);
                      setPayForm({
                        ...payForm,
                        paymentType: nextType,
                        amount: nextType === 'FULL' ? bal.toFixed(2) : payForm.amount,
                      });
                    }}
                    className="mt-1 w-full rounded-xl border border-[#E8E2D6] px-3 py-2 text-sm"
                  >
                    <option value="DEPOSIT">Deposit</option>
                    <option value="PARTIAL">Partial</option>
                    <option value="FULL">Full Settlement</option>
                  </select>
                </label>

                <label className="text-xs font-semibold text-[#26332F]/80">
                  Method
                  <select
                    value={payForm.paymentMethod}
                    onChange={(e) => setPayForm({ ...payForm, paymentMethod: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-[#E8E2D6] px-3 py-2 text-sm"
                  >
                    <option value="CASH">Cash</option>
                    <option value="CARD">Card</option>
                    <option value="BANK_TRANSFER">Bank Transfer</option>
                    <option value="ONLINE">Online</option>
                  </select>
                </label>
              </div>

              <label className="block text-xs font-semibold text-[#26332F]/80">
                Amount (LKR) *
                <input
                  required
                  min="0.01"
                  step="0.01"
                  type="number"
                  value={payForm.amount}
                  onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#E8E2D6] px-3 py-2 text-sm"
                />
              </label>

              <label className="block text-xs font-semibold text-[#26332F]/80">
                Receipt / Reference No (Optional)
                <input
                  type="text"
                  maxLength="80"
                  value={payForm.referenceNo}
                  onChange={(e) => setPayForm({ ...payForm, referenceNo: e.target.value })}
                  placeholder="e.g. POS-10492"
                  className="mt-1 w-full rounded-xl border border-[#E8E2D6] px-3 py-2 text-sm"
                />
              </label>

              <label className="block text-xs font-semibold text-[#26332F]/80">
                Notes (Optional)
                <input
                  type="text"
                  maxLength="2000"
                  value={payForm.notes}
                  onChange={(e) => setPayForm({ ...payForm, notes: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#E8E2D6] px-3 py-2 text-sm"
                />
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPayTarget(null)}
                  className="rounded-xl border border-[#E8E2D6] px-4 py-2 text-xs font-semibold text-[#26332F]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={recordingPay}
                  className="rounded-xl bg-[#123D35] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0E2F29] disabled:opacity-60"
                >
                  {recordingPay ? 'Saving...' : 'Save Payment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
