import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BedDouble,
  Bell,
  Building2,
  CalendarClock,
  CreditCard,
  Edit3,
  Eye,
  MessageSquare,
  XCircle,
} from 'lucide-react';
import { customerApi } from '../../api/customerApi';
import { HALL_VISIT_STATUS_STYLES, hallVisitApi } from '../../api/hallApi';
import { extractApiError } from '../../api/reportApi';
import {
  formatCurrencyLkr,
  formatDateShort,
  formatTimeShort,
  STATUS_BADGE_MAP,
} from '../../utils/dashboardFormat';

function StatusBadge({ status }) {
  const cls = STATUS_BADGE_MAP[status] || 'bg-stone-100 text-stone-700 border-stone-200';
  return (
    <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${cls}`}>
      {String(status || '').replaceAll('_', ' ')}
    </span>
  );
}

export default function CustomerDashboardPage() {
  const [dashboard, setDashboard] = useState(null);
  const [hallVisits, setHallVisits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [editingRoom, setEditingRoom] = useState(null);
  const [roomForm, setRoomForm] = useState({
    checkInDate: '',
    checkOutDate: '',
    guestCount: 1,
    specialRequests: '',
  });

  const [editingHall, setEditingHall] = useState(null);
  const [hallForm, setHallForm] = useState({
    eventDate: '',
    startTime: '',
    endTime: '',
    guestCount: 1,
    specialRequests: '',
  });
  const [saving, setSaving] = useState(false);

  const loadDashboard = useCallback(async () => {
    setError('');
    try {
      const [res, visitsRes] = await Promise.all([
        customerApi.getDashboard(),
        hallVisitApi.getMyVisits().catch(() => null),
      ]);
      setDashboard(res.data?.data || null);
      const visitData = visitsRes?.data?.data;
      setHallVisits(Array.isArray(visitData) ? visitData : visitData?.visits || []);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load your dashboard.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  function openRoomEdit(booking) {
    setEditingRoom(booking);
    setRoomForm({
      checkInDate: formatDateShort(booking.checkInDate),
      checkOutDate: formatDateShort(booking.checkOutDate),
      guestCount: booking.guestCount || 1,
      specialRequests: booking.specialRequests || '',
    });
    setNotice('');
    setError('');
  }

  function openHallEdit(resv) {
    setEditingHall(resv);
    setHallForm({
      eventDate: formatDateShort(resv.eventDate),
      startTime: formatTimeShort(resv.startTime),
      endTime: formatTimeShort(resv.endTime),
      guestCount: resv.guestCount || 1,
      specialRequests: resv.specialRequests || '',
    });
    setNotice('');
    setError('');
  }

  async function handleSaveRoomChange(e) {
    e.preventDefault();
    if (!editingRoom) return;
    setSaving(true);
    setError('');
    try {
      await customerApi.requestRoomBookingChange(editingRoom.id, {
        roomId: editingRoom.roomId,
        checkInDate: roomForm.checkInDate,
        checkOutDate: roomForm.checkOutDate,
        guestCount: Number(roomForm.guestCount),
        specialRequests: roomForm.specialRequests,
      });
      setEditingRoom(null);
      setNotice('Room booking request updated successfully.');
      await loadDashboard();
    } catch (err) {
      setError(extractApiError(err, 'Could not update room booking.'));
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveHallChange(e) {
    e.preventDefault();
    if (!editingHall) return;
    setSaving(true);
    setError('');
    try {
      await customerApi.requestHallReservationChange(editingHall.id, {
        eventDate: hallForm.eventDate,
        startTime: hallForm.startTime,
        endTime: hallForm.endTime,
        guestCount: Number(hallForm.guestCount),
        specialRequests: hallForm.specialRequests,
      });
      setEditingHall(null);
      setNotice('Hall reservation updated successfully.');
      await loadDashboard();
    } catch (err) {
      setError(extractApiError(err, 'Could not update hall reservation.'));
    } finally {
      setSaving(false);
    }
  }

  async function handleCancelRoom(booking) {
    if (!window.confirm(`Cancel room booking ${booking.bookingReference}?`)) return;
    setError('');
    setNotice('');
    try {
      await customerApi.cancelRoomBooking(booking.id);
      setNotice(`Room booking ${booking.bookingReference} cancelled.`);
      await loadDashboard();
    } catch (err) {
      setError(extractApiError(err, 'Could not cancel room booking.'));
    }
  }

  async function handleCancelHall(resv) {
    if (!window.confirm(`Cancel hall reservation ${resv.reservationReference}?`)) return;
    setError('');
    setNotice('');
    try {
      await customerApi.cancelHallReservation(resv.id);
      setNotice(`Hall reservation ${resv.reservationReference} cancelled.`);
      await loadDashboard();
    } catch (err) {
      setError(extractApiError(err, 'Could not cancel hall reservation.'));
    }
  }

  if (loading) {
    return <p className="text-sm text-stone-600">Loading your dashboard...</p>;
  }

  const customer = dashboard?.customer;
  const summary = dashboard?.summary || {};
  const roomBookings = dashboard?.roomBookings || [];
  const hallReservations = dashboard?.hallReservations || [];
  const recentPayments = dashboard?.recentPayments || [];
  const upcomingVisits = hallVisits.filter((v) => v.status === 'REQUESTED' || v.status === 'CONFIRMED').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-200 pb-4">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">
            Welcome back, {customer ? `${customer.firstName} ${customer.lastName}` : 'Guest'}
          </h1>
          <p className="mt-1 text-sm text-stone-500">
            Track your room bookings, hall reservations, payments, and support requests.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/rooms"
            className="rounded-lg bg-royal-700 px-3.5 py-2 text-sm font-semibold text-white hover:bg-royal-800"
          >
            Book a Room
          </Link>
          <Link
            to="/halls"
            className="rounded-lg border border-stone-300 px-3.5 py-2 text-sm font-semibold text-stone-700 hover:bg-stone-50"
          >
            Reserve a Hall
          </Link>
        </div>
      </div>

      {notice && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {notice}
        </div>
      )}
      {error && (
        <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-stone-200 bg-stone-50 p-4">
          <div className="flex items-center justify-between text-stone-500">
            <span className="text-xs font-medium uppercase tracking-wide">Room Bookings</span>
            <BedDouble className="h-4 w-4 text-royal-700" />
          </div>
          <p className="mt-2 text-2xl font-bold text-stone-900">{summary.totalRoomBookings ?? 0}</p>
          <p className="mt-1 text-xs text-stone-500">
            {summary.confirmedRoomBookings ?? 0} active · {summary.pendingRoomBookings ?? 0} pending
          </p>
        </div>

        <div className="rounded-xl border border-stone-200 bg-stone-50 p-4">
          <div className="flex items-center justify-between text-stone-500">
            <span className="text-xs font-medium uppercase tracking-wide">Hall Reservations</span>
            <Building2 className="h-4 w-4 text-royal-700" />
          </div>
          <p className="mt-2 text-2xl font-bold text-stone-900">{summary.totalHallReservations ?? 0}</p>
          <p className="mt-1 text-xs text-stone-500">
            {summary.confirmedHallReservations ?? 0} confirmed · {summary.pendingHallReservations ?? 0} pending
          </p>
          <p className="mt-0.5 text-xs text-stone-500">
            {hallVisits.length} hall visit(s) · {upcomingVisits} upcoming
          </p>
        </div>

        <div className="rounded-xl border border-stone-200 bg-stone-50 p-4">
          <div className="flex items-center justify-between text-stone-500">
            <span className="text-xs font-medium uppercase tracking-wide">Total Paid</span>
            <CreditCard className="h-4 w-4 text-royal-700" />
          </div>
          <p className="mt-2 text-xl font-bold text-stone-900">
            {formatCurrencyLkr(summary.totalPaidAmount ?? 0)}
          </p>
          <Link to="/customer/payments" className="mt-1 inline-block text-xs font-medium text-royal-700 hover:underline">
            View payment records →
          </Link>
        </div>

        <div className="rounded-xl border border-stone-200 bg-stone-50 p-4">
          <div className="flex items-center justify-between text-stone-500">
            <span className="text-xs font-medium uppercase tracking-wide">Alerts &amp; CRM</span>
            <Bell className="h-4 w-4 text-royal-700" />
          </div>
          <p className="mt-2 text-2xl font-bold text-stone-900">{summary.unreadNotifications ?? 0}</p>
          <p className="mt-1 text-xs text-stone-500">
            unread alerts · {summary.openComplaintsCount ?? 0} open complaints
          </p>
        </div>
      </div>

      {/* Room Booking History */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-stone-900">
            <CalendarClock className="h-5 w-5 text-royal-700" />
            Room Booking History
          </h2>
          <Link to="/customer/room-bookings" className="text-xs font-medium text-royal-700 hover:underline">
            Open full view →
          </Link>
        </div>

        {!roomBookings.length ? (
          <div className="rounded-lg border border-dashed border-stone-300 bg-stone-50 p-5 text-sm text-stone-600">
            You haven&apos;t submitted any room bookings yet.{' '}
            <Link to="/rooms" className="font-semibold text-royal-700 hover:underline">
              Browse rooms
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {roomBookings.map((b) => (
              <article key={b.id} className="rounded-xl border border-stone-200 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-stone-900">
                      {b.room?.title || 'Room'} ({b.room?.roomNumber}) ·{' '}
                      <span className="text-xs font-semibold tracking-wide text-stone-600">{b.bookingReference}</span>
                    </p>
                    <p className="mt-1 text-sm text-stone-600">
                      {formatDateShort(b.checkInDate)} → {formatDateShort(b.checkOutDate)} · {b.guestCount}{' '}
                      guest(s)
                    </p>
                    {b.specialRequests && (
                      <p className="mt-1 text-xs text-stone-500">Note: {b.specialRequests}</p>
                    )}
                    {b.rejectionReason && (
                      <p className="mt-1 text-xs font-medium text-rose-700">Reason: {b.rejectionReason}</p>
                    )}
                  </div>
                  <div className="text-right">
                    <StatusBadge status={b.status} />
                    <p className="mt-2 text-sm font-semibold text-stone-900">
                      {formatCurrencyLkr(b.totalPrice)}
                    </p>
                  </div>
                </div>

                {(b.status === 'PENDING' || b.status === 'CONFIRMED') && (
                  <div className="mt-3 flex flex-wrap justify-end gap-2 border-t border-stone-100 pt-3">
                    {b.status === 'PENDING' && (
                      <button
                        type="button"
                        onClick={() => openRoomEdit(b)}
                        className="inline-flex items-center gap-1.5 rounded-md border border-stone-300 px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Request Change
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleCancelRoom(b)}
                      className="inline-flex items-center gap-1.5 rounded-md border border-rose-200 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Cancel Booking
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Hall Reservation History */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-stone-900">
            <Building2 className="h-5 w-5 text-royal-700" />
            Hall Reservation History
          </h2>
          <Link to="/customer/hall-reservations" className="text-xs font-medium text-royal-700 hover:underline">
            Open full view →
          </Link>
        </div>

        {hallVisits.length > 0 && (
          <div className="space-y-2">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-stone-700">
              <Eye className="h-4 w-4 text-royal-700" />
              Hall Visits
            </h3>
            {hallVisits.slice(0, 5).map((v) => (
              <article key={v.id} className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-stone-200 p-4">
                <div>
                  <p className="font-semibold text-stone-900">
                    {(v.hall?.name || 'Hall') + ' visit'} ·{' '}
                    <span className="text-xs font-semibold tracking-wide text-stone-600">{v.visitReference}</span>
                  </p>
                  <p className="mt-1 text-sm text-stone-600">
                    {formatDateShort(v.visitDate)} · {formatTimeShort(v.startTime)}–{formatTimeShort(v.endTime)}
                  </p>
                  {v.staffNote && <p className="mt-1 text-xs text-stone-500">Hotel note: {v.staffNote}</p>}
                </div>
                <span
                  className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                    HALL_VISIT_STATUS_STYLES[v.status] || 'bg-stone-100 text-stone-700 border-stone-200'
                  }`}
                >
                  {String(v.status || '').replaceAll('_', ' ')}
                </span>
              </article>
            ))}
          </div>
        )}

        {!hallReservations.length ? (
          <div className="rounded-lg border border-dashed border-stone-300 bg-stone-50 p-5 text-sm text-stone-600">
            {hallVisits.length > 0
              ? 'No hall reservations yet. Our team reserves the hall with you at the hotel during your visit.'
              : 'No wedding or conference hall reservations yet.'}{' '}
            <Link to="/halls" className="font-semibold text-royal-700 hover:underline">
              Explore halls
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {hallReservations.map((r) => (
              <article key={r.id} className="rounded-xl border border-stone-200 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-stone-900">
                      {r.hall?.name || 'Hall'} — {r.eventType} ·{' '}
                      <span className="text-xs font-semibold tracking-wide text-stone-600">{r.reservationReference}</span>
                    </p>
                    <p className="mt-1 text-sm text-stone-600">
                      {formatDateShort(r.eventDate)} · {formatTimeShort(r.startTime)}–
                      {formatTimeShort(r.endTime)} · {r.guestCount} guests
                    </p>
                    {r.package?.name && (
                      <p className="mt-1 text-xs text-stone-500">Package: {r.package.name}</p>
                    )}
                    {r.rejectionReason && (
                      <p className="mt-1 text-xs font-medium text-rose-700">Reason: {r.rejectionReason}</p>
                    )}
                  </div>
                  <div className="text-right">
                    <StatusBadge status={r.status} />
                    <p className="mt-2 text-sm font-semibold text-stone-900">
                      {formatCurrencyLkr(r.totalPrice)}
                    </p>
                  </div>
                </div>

                {(r.status === 'PENDING' || r.status === 'CONFIRMED') && (
                  <div className="mt-3 flex flex-wrap justify-end gap-2 border-t border-stone-100 pt-3">
                    <button
                      type="button"
                      onClick={() => openHallEdit(r)}
                      className="inline-flex items-center gap-1.5 rounded-md border border-stone-300 px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Request Change
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCancelHall(r)}
                      className="inline-flex items-center gap-1.5 rounded-md border border-rose-200 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Cancel Reservation
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Recent Payments + Support Shortcut */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="rounded-xl border border-stone-200 p-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-stone-900">Recent Payments</h2>
            <Link to="/customer/payments" className="text-xs font-medium text-royal-700 hover:underline">
              View all →
            </Link>
          </div>
          {!recentPayments.length ? (
            <p className="mt-3 text-sm text-stone-500">No payments recorded yet.</p>
          ) : (
            <ul className="mt-3 divide-y divide-stone-100 text-sm">
              {recentPayments.slice(0, 5).map((p) => (
                <li key={p.id} className="flex items-center justify-between py-2">
                  <div>
                    <p className="font-medium text-stone-800">
                      {p.paymentType} ({p.paymentMethod.replaceAll('_', ' ')})
                    </p>
                    <p className="text-xs text-stone-500">
                      {p.roomBooking?.bookingReference || p.hallReservation?.reservationReference || 'Payment'} ·{' '}
                      {formatDateShort(p.paidAt)}
                    </p>
                  </div>
                  <span className="font-semibold text-stone-900">{formatCurrencyLkr(p.amount)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="flex flex-col justify-between rounded-xl border border-stone-200 bg-royal-50/40 p-4">
          <div>
            <h2 className="flex items-center gap-2 text-base font-semibold text-stone-900">
              <MessageSquare className="h-4 w-4 text-royal-700" />
              Customer Support &amp; Feedback
            </h2>
            <p className="mt-1 text-sm text-stone-600">
              Need assistance with a stay, have an enquiry, or want to share a review or complaint?
            </p>
            <p className="mt-3 text-xs text-stone-500">
              Submitted: {summary.enquiriesCount ?? 0} enquiries · {summary.feedbackCount ?? 0} reviews ·{' '}
              {summary.openComplaintsCount ?? 0} active complaints
            </p>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link
              to="/customer/feedback"
              className="rounded-lg bg-royal-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-royal-800"
            >
              Open Feedback &amp; Enquiries
            </Link>
            <Link
              to="/customer/profile"
              className="rounded-lg border border-stone-300 bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50"
            >
              Manage Profile
            </Link>
          </div>
        </section>
      </div>

      {/* Room Change Request Modal */}
      {editingRoom && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-stone-900">
              Request Room Booking Change ({editingRoom.bookingReference})
            </h3>
            <form onSubmit={handleSaveRoomChange} className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-stone-700">Check-in Date</label>
                  <input
                    type="date"
                    required
                    value={roomForm.checkInDate}
                    onChange={(e) => setRoomForm((p) => ({ ...p, checkInDate: e.target.value }))}
                    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-700">Check-out Date</label>
                  <input
                    type="date"
                    required
                    value={roomForm.checkOutDate}
                    onChange={(e) => setRoomForm((p) => ({ ...p, checkOutDate: e.target.value }))}
                    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-700">Guest Count</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={roomForm.guestCount}
                  onChange={(e) => setRoomForm((p) => ({ ...p, guestCount: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-700">Special Requests</label>
                <textarea
                  rows={3}
                  value={roomForm.specialRequests}
                  onChange={(e) => setRoomForm((p) => ({ ...p, specialRequests: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingRoom(null)}
                  className="rounded-lg border border-stone-300 px-4 py-2 text-sm text-stone-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-royal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-royal-800 disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Hall Change Request Modal */}
      {editingHall && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-stone-900">
              Request Hall Reservation Change ({editingHall.reservationReference})
            </h3>
            <form onSubmit={handleSaveHallChange} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-medium text-stone-700">Event Date</label>
                <input
                  type="date"
                  required
                  value={hallForm.eventDate}
                  onChange={(e) => setHallForm((p) => ({ ...p, eventDate: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-stone-700">Start Time</label>
                  <input
                    type="time"
                    required
                    value={hallForm.startTime}
                    onChange={(e) => setHallForm((p) => ({ ...p, startTime: e.target.value }))}
                    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-700">End Time</label>
                  <input
                    type="time"
                    required
                    value={hallForm.endTime}
                    onChange={(e) => setHallForm((p) => ({ ...p, endTime: e.target.value }))}
                    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-700">Guest Count</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={hallForm.guestCount}
                  onChange={(e) => setHallForm((p) => ({ ...p, guestCount: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-700">Special Requests</label>
                <textarea
                  rows={3}
                  value={hallForm.specialRequests}
                  onChange={(e) => setHallForm((p) => ({ ...p, specialRequests: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingHall(null)}
                  className="rounded-lg border border-stone-300 px-4 py-2 text-sm text-stone-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-royal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-royal-800 disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
