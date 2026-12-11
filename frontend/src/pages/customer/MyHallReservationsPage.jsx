import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import MyHallVisits from '../../components/halls/MyHallVisits';
import { Calendar, CreditCard, Edit3, Timer, Users, XCircle } from 'lucide-react';
import OnlinePaymentModal from '../../components/payments/OnlinePaymentModal';
import { MIN_DEPOSIT_PERCENT } from '../../api/bookingApi';
import {
  formatDateOnly,
  formatLkr,
  formatTimeOnly,
  getHallImageUrl,
  HALL_STATUS_STYLES,
  hallApi,
} from '../../api/hallApi';

export default function MyHallReservationsPage() {
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMessage, setActionMessage] = useState('');

  const [editingItem, setEditingItem] = useState(null);
  const [editDate, setEditDate] = useState('');
  const [editStart, setEditStart] = useState('');
  const [editEnd, setEditEnd] = useState('');
  const [editGuests, setEditGuests] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [payTarget, setPayTarget] = useState(null);

  async function loadMyReservations() {
    setLoading(true);
    setError('');
    try {
      const res = await hallApi.getMyReservations();
      setReservations(res.data?.data?.reservations || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load your hall reservations.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadMyReservations();
  }, []);

  function openEditModal(item) {
    setEditingItem(item);
    setEditDate(formatDateOnly(item.eventDate));
    setEditStart(formatTimeOnly(item.startTime));
    setEditEnd(formatTimeOnly(item.endTime));
    setEditGuests(String(item.guestCount));
    setEditNotes(item.specialRequests || '');
    setActionMessage('');
  }

  async function handleSaveChange(e) {
    e.preventDefault();
    if (!editingItem) return;
    setSaving(true);
    setError('');
    try {
      await hallApi.requestChange(editingItem.id, {
        eventDate: editDate,
        startTime: editStart,
        endTime: editEnd,
        guestCount: Number(editGuests),
        specialRequests: editNotes,
      });
      setEditingItem(null);
      setActionMessage('Reservation details updated successfully.');
      await loadMyReservations();
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to update reservation.');
    } finally {
      setSaving(false);
    }
  }

  async function handleCancel(item) {
    if (!window.confirm(`Cancel reservation ${item.reservationReference} for ${item.hall?.name}?`)) {
      return;
    }
    setError('');
    try {
      await hallApi.cancelMyReservation(item.id);
      setActionMessage(`Reservation ${item.reservationReference} has been cancelled.`);
      await loadMyReservations();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to cancel reservation.');
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 pb-4">
        <div>
          <h1 className="text-xl font-bold text-stone-900">My Hall Reservations</h1>
          <p className="mt-0.5 text-sm text-stone-600">
            Track your hall visits, your wedding, banquet, and conference reservations, quotation
            totals, and payment balances.
          </p>
        </div>
        <Link
          to="/halls"
          className="rounded-md bg-royal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-royal-800"
        >
          Book a Hall Visit
        </Link>
      </div>

      <MyHallVisits />

      {actionMessage && (
        <div className="mt-4 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">
          {actionMessage}
        </div>
      )}

      {error && (
        <div className="mt-4 rounded-md border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="mt-6 space-y-4">
          {[1, 2].map((n) => (
            <div key={n} className="h-36 animate-pulse rounded-lg bg-stone-100" />
          ))}
        </div>
      ) : reservations.length === 0 ? (
        <div className="mt-8 rounded-lg border border-dashed border-stone-300 p-8 text-center">
          <Calendar className="mx-auto h-10 w-10 text-stone-400" />
          <h2 className="mt-3 text-base font-semibold text-stone-900">No Hall Reservations Yet</h2>
          <p className="mt-1 text-sm text-stone-600">
            Pick a free date on any hall page and book it online. Your reservations will show here.
          </p>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {reservations.map((item) => (
            <div
              key={item.id}
              className="rounded-lg border border-stone-200 bg-stone-50 p-5 shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-4">
                  <img
                    src={getHallImageUrl(item.hall)}
                    alt={item.hall?.name || 'Hall'}
                    onError={(e) => {
                      e.currentTarget.src = '/assets/halls/kings-court.jpg';
                    }}
                    className="h-24 w-32 shrink-0 rounded-md border border-stone-200 object-cover"
                  />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-stone-500">
                        {item.reservationReference}
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                          HALL_STATUS_STYLES[item.status] || 'bg-stone-100 text-stone-700'
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>
                    <h2 className="mt-1 text-lg font-bold text-stone-900">
                      {item.hall?.name} — {item.eventType}
                    </h2>
                    <p className="mt-1 flex flex-wrap items-center gap-4 text-xs text-stone-600">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5 text-royal-700" />
                        {formatDateOnly(item.eventDate)} ({formatTimeOnly(item.startTime)} -{' '}
                        {formatTimeOnly(item.endTime)})
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3.5 w-3.5 text-royal-700" />
                        {item.guestCount} Guests
                      </span>
                    </p>
                  </div>
                </div>

                <div className="rounded-md border border-stone-200 bg-white px-4 py-2 text-right text-xs">
                  <div className="text-stone-500">
                    Quotation Total:{' '}
                    <strong className="text-stone-900">{formatLkr(item.totalPrice)}</strong>
                  </div>
                  <div className="text-emerald-700">
                    Paid: <strong>{formatLkr(item.paidAmount)}</strong>
                  </div>
                  <div className="text-royal-800">
                    Balance: <strong>{formatLkr(item.remainingBalance)}</strong>
                  </div>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-2 text-xs text-stone-700">
                {item.package && (
                  <span className="rounded bg-white px-2.5 py-1 ring-1 ring-stone-200">
                    Package: <strong>{item.package.name}</strong>
                  </span>
                )}
                {item.services?.map((svc) => (
                  <span key={svc.id} className="rounded bg-white px-2.5 py-1 ring-1 ring-stone-200">
                    +{svc.name}
                  </span>
                ))}
              </div>

              {item.specialRequests && (
                <p className="mt-2 text-xs text-stone-600">
                  <strong>Notes:</strong> {item.specialRequests}
                </p>
              )}

              {item.status === 'PENDING' && Number(item.paidAmount || 0) === 0 && (
                <div className="mt-3 flex items-center gap-2 rounded border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                  <Timer className="h-3.5 w-3.5 shrink-0" />
                  {item.holdActive
                    ? `Waiting for your deposit. The hall is held for you until ${new Date(item.holdExpiresAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.`
                    : `Waiting for your deposit. Pay at least ${MIN_DEPOSIT_PERCENT}% to confirm; if the session is still free it is confirmed straight away.`}
                </div>
              )}

              {item.status === 'REJECTED' && item.rejectionReason && (
                <div className="mt-3 rounded border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                  <strong>Staff Reason:</strong> {item.rejectionReason}
                </div>
              )}

              <div className="mt-4 flex flex-wrap gap-2 border-t border-stone-200 pt-3">
                {item.status === 'PENDING' && (
                  <button
                    type="button"
                    onClick={() => openEditModal(item)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-100"
                  >
                    <Edit3 className="h-3.5 w-3.5" /> Request Change
                  </button>
                )}

                {['PENDING', 'CONFIRMED', 'COMPLETED'].includes(item.status) &&
                  Number(item.remainingBalance || 0) > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setPayTarget({
                          reservationType: 'HALL',
                          id: item.id,
                          reference: item.reservationReference,
                          title: item.hall?.name || 'Hall Reservation',
                          total: item.totalPrice,
                          paid: item.paidAmount || 0,
                          balance: item.remainingBalance,
                          status: item.status,
                        })
                      }
                      className="inline-flex items-center gap-1.5 rounded-md bg-royal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-royal-800"
                    >
                      <CreditCard className="h-3.5 w-3.5" />
                      {item.status === 'PENDING' ? 'Pay Deposit to Confirm' : 'Pay Online'}
                    </button>
                  )}

                {(item.status === 'PENDING' || item.status === 'CONFIRMED') && (
                  <button
                    type="button"
                    onClick={() => handleCancel(item)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                  >
                    <XCircle className="h-3.5 w-3.5" /> Cancel Reservation
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {editingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl">
            <h2 className="text-lg font-bold text-stone-900">
              Update Reservation ({editingItem.reservationReference})
            </h2>
            <form onSubmit={handleSaveChange} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-stone-700">Event Date</label>
                <input
                  type="date"
                  value={editDate}
                  onChange={(e) => setEditDate(e.target.value)}
                  required
                  className="mt-1 w-full rounded border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-stone-700">Start Time</label>
                  <input
                    type="time"
                    value={editStart}
                    onChange={(e) => setEditStart(e.target.value)}
                    required
                    className="mt-1 w-full rounded border border-stone-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-700">End Time</label>
                  <input
                    type="time"
                    value={editEnd}
                    onChange={(e) => setEditEnd(e.target.value)}
                    required
                    className="mt-1 w-full rounded border border-stone-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700">Guest Count</label>
                <input
                  type="number"
                  min="1"
                  max={editingItem.hall?.capacity || 1000}
                  value={editGuests}
                  onChange={(e) => setEditGuests(e.target.value)}
                  required
                  className="mt-1 w-full rounded border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700">Special Requests</label>
                <textarea
                  rows="3"
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  className="mt-1 w-full rounded border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="rounded border border-stone-300 px-4 py-2 text-xs font-semibold text-stone-700"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded bg-royal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-royal-800 disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {payTarget && (
        <OnlinePaymentModal
          reservation={payTarget}
          onClose={() => {
            setPayTarget(null);
            loadMyReservations();
          }}
          onCompleted={() => loadMyReservations()}
        />
      )}
    </div>
  );
}
