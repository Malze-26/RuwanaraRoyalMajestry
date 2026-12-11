import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BedDouble,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  Edit3,
  KeyRound,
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
  resolveRoomImageUrl,
  toIsoDateOnly,
  todayIsoUtc,
} from '../../api/bookingApi';
import OnlinePaymentModal from '../../components/payments/OnlinePaymentModal';

const STATUS_TABS = [
  { id: 'ALL', label: 'All' },
  { id: 'PENDING', label: 'Awaiting Payment' },
  { id: 'CONFIRMED', label: 'Confirmed' },
  { id: 'CHECKED_IN', label: 'Checked In' },
  { id: 'CHECKED_OUT', label: 'Checked Out' },
  { id: 'CLOSED', label: 'Cancelled / Rejected' },
];

export default function MyRoomBookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [statusTab, setStatusTab] = useState('ALL');
  const [search, setSearch] = useState('');

  // Edit pending booking modal
  const [editing, setEditing] = useState(null);
  const [editForm, setEditForm] = useState({
    checkInDate: '',
    checkOutDate: '',
    guestCount: '1',
    specialRequests: '',
  });
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState('');

  // Cancel confirmation modal
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  // Online Payment Modal
  const [payTarget, setPayTarget] = useState(null);

  const loadBookings = useCallback(async () => {
    setError('');
    setLoading(true);
    try {
      const list = await bookingApi.getMyBookings();
      setBookings(list);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not load your room bookings.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const summary = useMemo(() => {
    const pending = bookings.filter((b) => b.status === 'PENDING').length;
    const active = bookings.filter((b) => ['CONFIRMED', 'CHECKED_IN'].includes(b.status)).length;
    const totalBalance = bookings
      .filter((b) => !['CANCELLED', 'REJECTED'].includes(b.status))
      .reduce((acc, b) => acc + Number(b.remainingBalance || 0), 0);
    return { total: bookings.length, pending, active, totalBalance };
  }, [bookings]);

  const filteredBookings = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bookings.filter((b) => {
      const matchesTab =
        statusTab === 'ALL'
          ? true
          : statusTab === 'CLOSED'
          ? ['CANCELLED', 'REJECTED'].includes(b.status)
          : b.status === statusTab;
      const matchesSearch =
        !q ||
        (b.bookingReference || '').toLowerCase().includes(q) ||
        (b.room?.title || '').toLowerCase().includes(q) ||
        (b.room?.roomNumber || '').toLowerCase().includes(q);
      return matchesTab && matchesSearch;
    });
  }, [bookings, statusTab, search]);

  function openEditModal(booking) {
    setEditing(booking);
    setEditError('');
    setEditForm({
      checkInDate: toIsoDateOnly(booking.checkInDate),
      checkOutDate: toIsoDateOnly(booking.checkOutDate),
      guestCount: String(booking.guestCount || 1),
      specialRequests: booking.specialRequests || '',
    });
  }

  async function handleSaveEdit(e) {
    e.preventDefault();
    if (!editing) return;
    setEditError('');
    if (editForm.checkOutDate <= editForm.checkInDate) {
      setEditError('Check-out date must be after check-in date.');
      return;
    }
    setSavingEdit(true);
    try {
      await bookingApi.updatePendingBooking(editing.id, {
        roomId: editing.room?.id,
        checkInDate: editForm.checkInDate,
        checkOutDate: editForm.checkOutDate,
        guestCount: Number(editForm.guestCount),
        specialRequests: editForm.specialRequests.trim() || undefined,
      });
      setNotice(`Booking ${editing.bookingReference} updated successfully.`);
      setEditing(null);
      await loadBookings();
    } catch (requestError) {
      setEditError(
        requestError.response?.data?.message || 'Could not update your booking request.'
      );
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleConfirmCancel() {
    if (!cancelTarget) return;
    setCancelling(true);
    setError('');
    try {
      await bookingApi.cancelBooking(cancelTarget.id);
      setNotice(`Booking ${cancelTarget.bookingReference} has been cancelled.`);
      setCancelTarget(null);
      await loadBookings();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not cancel this booking.');
      setCancelTarget(null);
    } finally {
      setCancelling(false);
    }
  }

  const editNights = editing
    ? calculateNights(editForm.checkInDate, editForm.checkOutDate)
    : 0;
  const editEstimate = editing
    ? Math.max(
        0,
        Number(editing.room?.pricePerNight || editing.pricePerNight || 0) * editNights -
          Number(editing.discountAmount || 0)
      )
    : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E8E2D6] pb-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#C5A46D]">
            Customer Reservations
          </p>
          <h1 className="mt-0.5 font-serif text-2xl font-bold text-[#123D35]">
            My Room Bookings
          </h1>
          <p className="mt-0.5 text-sm text-[#26332F]/75">
            Track confirmation status, room assignments, and payment balances.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/customer/payments"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E8E2D6] bg-white px-3.5 py-2 text-xs font-semibold text-[#123D35] hover:bg-[#F7F4ED]"
          >
            <CreditCard className="h-4 w-4 text-[#C5A46D]" />
            My Payments
          </Link>
          <Link
            to="/rooms/book"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#123D35] px-4 py-2 text-xs font-semibold text-[#F7F4ED] hover:bg-[#0E2F29]"
          >
            <BedDouble className="h-4 w-4 text-[#C5A46D]" />
            Book a Room
          </Link>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[#E8E2D6] bg-[#F7F4ED]/60 p-4">
          <p className="text-xs font-medium text-[#26332F]/65">Total Bookings</p>
          <p className="mt-1 text-2xl font-bold text-[#123D35]">{summary.total}</p>
        </div>
        <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4">
          <p className="text-xs font-medium text-amber-800">Pending Review</p>
          <p className="mt-1 text-2xl font-bold text-amber-900">{summary.pending}</p>
        </div>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
          <p className="text-xs font-medium text-emerald-800">Confirmed / Active</p>
          <p className="mt-1 text-2xl font-bold text-emerald-900">{summary.active}</p>
        </div>
        <div className="rounded-xl border border-[#C5A46D]/40 bg-white p-4">
          <p className="text-xs font-medium text-[#26332F]/65">Outstanding Balance</p>
          <p className="mt-1 text-xl font-bold text-[#123D35]">
            {formatLkr(summary.totalBalance)}
          </p>
        </div>
      </div>

      {/* Filter Tabs + Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusTab(tab.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                statusTab === tab.id
                  ? 'bg-[#123D35] text-[#F7F4ED]'
                  : 'border border-[#E8E2D6] bg-white text-[#26332F]/80 hover:bg-[#F7F4ED]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#26332F]/45" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search reference or room..."
            className="w-full rounded-xl border border-[#E8E2D6] bg-white py-2 pl-9 pr-3 text-xs focus:border-[#123D35] focus:outline-none"
          />
        </div>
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

      {/* List */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((n) => (
            <div
              key={n}
              className="h-40 animate-pulse rounded-2xl border border-[#E8E2D6] bg-[#F7F4ED]"
            />
          ))}
        </div>
      ) : filteredBookings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#E8E2D6] bg-[#F7F4ED]/50 p-10 text-center">
          <BedDouble className="mx-auto h-10 w-10 text-[#C5A46D]" />
          <h2 className="mt-3 font-serif text-lg font-bold text-[#123D35]">
            {bookings.length === 0 ? 'No Room Bookings Yet' : 'No Matching Bookings'}
          </h2>
          <p className="mt-1 text-sm text-[#26332F]/70">
            {bookings.length === 0
              ? 'Explore our rooms & suites to request your stay at Ruwanara Royal Majestry.'
              : 'Try switching status tabs or clearing your search filter.'}
          </p>
          {bookings.length === 0 && (
            <Link
              to="/rooms/book"
              className="mt-4 inline-flex rounded-xl bg-[#123D35] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0E2F29]"
            >
              Search Available Rooms
            </Link>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredBookings.map((booking) => {
            const roomImg = resolveRoomImageUrl(booking.room?.images?.[0]?.imageUrl);
            const nights = booking.nights || calculateNights(booking.checkInDate, booking.checkOutDate);
            const statusClass =
              BOOKING_STATUS_BADGES[booking.status] ||
              'border-stone-200 bg-stone-100 text-stone-700';
            const payClass =
              PAYMENT_SUMMARY_BADGES[booking.paymentSummaryStatus] ||
              'border-stone-200 bg-stone-100 text-stone-700';

            return (
              <article
                key={booking.id}
                className="overflow-hidden rounded-2xl border border-[#E8E2D6] bg-white shadow-sm transition hover:border-[#C5A46D]/80"
              >
                <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex flex-col gap-4 sm:flex-row">
                    <img
                      src={roomImg}
                      alt={booking.room?.title || 'Room'}
                      onError={(e) => {
                        e.currentTarget.src = '/images/hotel/guest-room.jpg';
                      }}
                      className="h-28 w-full shrink-0 rounded-xl border border-[#E8E2D6] object-cover sm:w-36"
                    />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-[#F7F4ED] px-2.5 py-0.5 font-mono text-xs font-bold text-[#123D35]">
                          {booking.bookingReference}
                        </span>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusClass}`}
                        >
                          {booking.status.replaceAll('_', ' ')}
                        </span>
                        {booking.paymentSummaryStatus && (
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${payClass}`}
                          >
                            {booking.paymentSummaryStatus.replaceAll('_', ' ')}
                          </span>
                        )}
                      </div>

                      <h2 className="mt-2 font-serif text-lg font-bold text-[#123D35]">
                        {booking.room?.title || 'Room'} · Room #{booking.room?.roomNumber}
                      </h2>

                      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#26332F]/75">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5 text-[#C5A46D]" />
                          {formatUtcDate(booking.checkInDate)} →{' '}
                          {formatUtcDate(booking.checkOutDate)} ({nights}{' '}
                          {nights === 1 ? 'night' : 'nights'})
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Users className="h-3.5 w-3.5 text-[#C5A46D]" />
                          {booking.guestCount} {booking.guestCount === 1 ? 'Guest' : 'Guests'}
                        </span>
                      </div>

                      {booking.assignment && (
                        <div className="mt-2.5 inline-flex flex-wrap items-center gap-2 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-[11px] font-medium text-sky-900">
                          <KeyRound className="h-3.5 w-3.5 text-sky-700" />
                          <span>
                            Assigned Room #{booking.assignment.room?.roomNumber || booking.room?.roomNumber}
                          </span>
                          {booking.assignment.checkedInAt && (
                            <span>
                              · Checked in {new Date(booking.assignment.checkedInAt).toLocaleString()}
                            </span>
                          )}
                          {booking.assignment.checkedOutAt && (
                            <span>
                              · Checked out {new Date(booking.assignment.checkedOutAt).toLocaleString()}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Financial Box */}
                  <div className="shrink-0 rounded-xl border border-[#E8E2D6] bg-[#F7F4ED]/70 px-4 py-3 text-xs sm:min-w-[200px] sm:text-right">
                    <div className="flex justify-between gap-4 text-[#26332F]/70 sm:block">
                      <span>Booking Total</span>
                      <p className="font-bold text-[#123D35]">{formatLkr(booking.totalPrice)}</p>
                    </div>
                    {Number(booking.discountAmount || 0) > 0 && (
                      <p className="mt-0.5 text-[11px] text-emerald-700">
                        Discount ({booking.offer?.promoCode || 'Offer'}): -
                        {formatLkr(booking.discountAmount)}
                      </p>
                    )}
                    <div className="mt-1.5 flex justify-between gap-4 border-t border-[#E8E2D6] pt-1.5 sm:block">
                      <span className="text-emerald-700">
                        Paid: <strong>{formatLkr(booking.paidAmount || 0)}</strong>
                      </span>
                      <p className="text-[#123D35]">
                        Balance: <strong>{formatLkr(booking.remainingBalance ?? booking.totalPrice)}</strong>
                      </p>
                    </div>
                  </div>
                </div>

                {booking.specialRequests && (
                  <div className="mx-5 mb-3 rounded-lg bg-[#F7F4ED] px-3 py-2 text-xs text-[#26332F]/80">
                    <strong>Special Requests:</strong> {booking.specialRequests}
                  </div>
                )}

                {booking.status === 'PENDING' && (
                  <div className="mx-5 mb-3 flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                    <Clock className="h-3.5 w-3.5 shrink-0" />
                    {Number(booking.paidAmount || 0) > 0
                      ? 'Payment received. Our team is checking this booking.'
                      : booking.holdActive
                        ? `Waiting for payment. The room is held for you until ${new Date(booking.holdExpiresAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.`
                        : 'Waiting for payment. Pay now to confirm: if the nights are still free, your booking is confirmed straight away.'}
                  </div>
                )}

                {booking.rejectionReason && (
                  <div className="mx-5 mb-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                    <strong>Rejection Reason:</strong> {booking.rejectionReason}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E8E2D6] bg-[#F7F4ED]/40 px-5 py-3">
                  <div className="text-[11px] text-[#26332F]/60">
                    Requested on {new Date(booking.createdAt).toLocaleDateString()}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {booking.status === 'PENDING' && (
                      <button
                        type="button"
                        onClick={() => openEditModal(booking)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#E8E2D6] bg-white px-3 py-1.5 text-xs font-semibold text-[#123D35] hover:bg-[#F7F4ED]"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Modify Request
                      </button>
                    )}

                    {['PENDING', 'CONFIRMED'].includes(booking.status) && (
                      <button
                        type="button"
                        onClick={() => setCancelTarget(booking)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Cancel Booking
                      </button>
                    )}

                    {['PENDING', 'CONFIRMED', 'CHECKED_IN', 'CHECKED_OUT'].includes(booking.status) &&
                      Number(booking.remainingBalance ?? booking.totalPrice ?? 0) > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            setPayTarget({
                              reservationType: 'ROOM',
                              id: booking.id,
                              reference: booking.bookingReference,
                              title: `${booking.room?.title || 'Room'} (#${booking.room?.roomNumber || '-'})`,
                              total: booking.totalPrice,
                              paid: booking.paidAmount || 0,
                              balance: booking.remainingBalance ?? booking.totalPrice,
                              status: booking.status,
                            })
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#123D35] px-3.5 py-1.5 text-xs font-semibold text-[#F7F4ED] shadow-sm transition hover:bg-[#0E2F29]"
                        >
                          <CreditCard className="h-3.5 w-3.5 text-[#C5A46D]" />
                          {booking.status === 'PENDING' ? 'Pay to Confirm' : 'Pay Online'}
                        </button>
                      )}

                    {Number(booking.paidAmount || 0) > 0 && (
                      <Link
                        to="/customer/payments"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#C5A46D]/70 bg-white px-3 py-1.5 text-xs font-semibold text-[#123D35] hover:bg-[#F7F4ED]"
                      >
                        <CreditCard className="h-3.5 w-3.5 text-[#C5A46D]" />
                        Payment Receipt
                      </Link>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Edit Pending Booking Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#26332F]/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-[#E8E2D6] bg-white p-6 shadow-xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#C5A46D]">
              Modify Pending Request
            </p>
            <h2 className="mt-1 font-serif text-xl font-bold text-[#123D35]">
              {editing.bookingReference}
            </h2>
            <p className="mt-0.5 text-xs text-[#26332F]/70">
              Room #{editing.room?.roomNumber} · {editing.room?.title}
            </p>

            <form onSubmit={handleSaveEdit} className="mt-4 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <label className="text-xs font-semibold text-[#26332F]/80">
                  Check-in Date
                  <input
                    type="date"
                    min={todayIsoUtc()}
                    required
                    value={editForm.checkInDate}
                    onChange={(e) => setEditForm({ ...editForm, checkInDate: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-[#E8E2D6] px-3 py-2 text-sm"
                  />
                </label>
                <label className="text-xs font-semibold text-[#26332F]/80">
                  Check-out Date
                  <input
                    type="date"
                    min={editForm.checkInDate}
                    required
                    value={editForm.checkOutDate}
                    onChange={(e) => setEditForm({ ...editForm, checkOutDate: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-[#E8E2D6] px-3 py-2 text-sm"
                  />
                </label>
              </div>

              <label className="block text-xs font-semibold text-[#26332F]/80">
                Guests (Max {editing.room?.capacity || 4})
                <input
                  type="number"
                  min="1"
                  max={editing.room?.capacity || 10}
                  required
                  value={editForm.guestCount}
                  onChange={(e) => setEditForm({ ...editForm, guestCount: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#E8E2D6] px-3 py-2 text-sm"
                />
              </label>

              <label className="block text-xs font-semibold text-[#26332F]/80">
                Special Requests
                <textarea
                  rows="3"
                  maxLength="2000"
                  value={editForm.specialRequests}
                  onChange={(e) =>
                    setEditForm({ ...editForm, specialRequests: e.target.value })
                  }
                  className="mt-1 w-full rounded-xl border border-[#E8E2D6] px-3 py-2 text-sm"
                />
              </label>

              <div className="rounded-xl bg-[#F7F4ED] p-3 text-xs text-[#123D35]">
                Updated Stay Estimate ({editNights} nights):{' '}
                <strong>{formatLkr(editEstimate)}</strong>
              </div>

              {editError && (
                <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">
                  {editError}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="rounded-xl border border-[#E8E2D6] px-4 py-2 text-xs font-semibold text-[#26332F]"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="rounded-xl bg-[#123D35] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0E2F29] disabled:opacity-60"
                >
                  {savingEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Cancel Booking Confirmation Modal */}
      {cancelTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#26332F]/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-[#E8E2D6] bg-white p-6 shadow-xl">
            <h2 className="font-serif text-xl font-bold text-[#123D35]">
              Cancel Room Booking?
            </h2>
            <p className="mt-2 text-sm text-[#26332F]/80">
              Are you sure you want to cancel booking{' '}
              <strong className="font-mono">{cancelTarget.bookingReference}</strong> for{' '}
              <strong>{cancelTarget.room?.title}</strong>? This action cannot be undone.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCancelTarget(null)}
                className="rounded-xl border border-[#E8E2D6] px-4 py-2 text-xs font-semibold text-[#26332F]"
              >
                Keep Booking
              </button>
              <button
                type="button"
                disabled={cancelling}
                onClick={handleConfirmCancel}
                className="rounded-xl bg-rose-700 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-800 disabled:opacity-60"
              >
                {cancelling ? 'Cancelling...' : 'Yes, Cancel Booking'}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Online Payment Checkout Modal */}
      {payTarget && (
        <OnlinePaymentModal
          reservation={payTarget}
          onClose={() => setPayTarget(null)}
          onCompleted={() => {
            setNotice(`Online payment update received for ${payTarget.reference}.`);
            loadBookings();
          }}
        />
      )}
    </div>
  );
}
