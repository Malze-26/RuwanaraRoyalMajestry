import { useCallback, useEffect, useState } from 'react';
import axiosClient from '../../api/axiosClient';

const STATUSES = ['', 'PENDING', 'CONFIRMED', 'REJECTED', 'CANCELLED', 'CHECKED_IN', 'CHECKED_OUT'];

export default function ManageRoomBookings() {
  const [bookings, setBookings] = useState([]);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const loadBookings = useCallback(async () => {
    setError('');
    setLoading(true);
    try {
      const response = await axiosClient.get('/room-bookings', { params: status ? { status } : {} });
      setBookings(response.data.data || []);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not load room bookings.');
    } finally {
      setLoading(false);
    }
  }, [status]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  async function perform(action, booking) {
    setError('');
    try {
      if (action === 'reject') {
        const reason = window.prompt('Reason for rejecting this booking:');
        if (!reason?.trim()) return;
        await axiosClient.patch(`/room-bookings/${booking.id}/reject`, { reason });
      } else if (action === 'confirm') {
        await axiosClient.patch(`/room-bookings/${booking.id}/confirm`);
      } else if (action === 'assign') {
        await axiosClient.post('/room-assignments', { roomBookingId: booking.id });
      } else {
        await axiosClient.patch(`/room-assignments/${booking.assignment.id}/${action}`);
      }
      await loadBookings();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not update this booking.');
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">Manage room bookings</h1>
          <p className="mt-1 text-sm text-stone-600">Review requests, confirm availability, and manage room check-in/out.</p>
        </div>
        <label className="text-sm font-medium text-stone-700">
          Status
          <select value={status} onChange={(event) => setStatus(event.target.value)} className="ml-2 rounded-md border border-stone-300 px-3 py-2">
            {STATUSES.map((item) => <option key={item || 'ALL'} value={item}>{item || 'All'}</option>)}
          </select>
        </label>
      </div>
      {error && <p role="alert" className="mt-4 rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {loading ? <p className="mt-5 text-sm text-stone-600">Loading bookings…</p> : (
        <div className="mt-5 space-y-4">
          {!bookings.length && <p className="rounded-lg bg-white p-5 text-sm text-stone-600">No bookings found.</p>}
          {bookings.map((booking) => (
            <article key={booking.id} className="rounded-lg border border-stone-200 bg-white p-4">
              <div className="flex flex-wrap justify-between gap-3">
                <div>
                  <h2 className="font-semibold text-stone-900">{booking.bookingReference} · {booking.room?.title}</h2>
                  <p className="mt-1 text-sm text-stone-600">
                    {booking.customer?.firstName} {booking.customer?.lastName} ({booking.customer?.user?.email})
                  </p>
                  <p className="mt-1 text-sm text-stone-600">
                    Room {booking.room?.roomNumber} · {new Date(booking.checkInDate).toLocaleDateString()} – {new Date(booking.checkOutDate).toLocaleDateString()} · {booking.guestCount} guest(s)
                  </p>
                </div>
                <span className="h-fit rounded-full bg-stone-100 px-3 py-1 text-xs font-semibold text-stone-700">{booking.status.replaceAll('_', ' ')}</span>
              </div>
              {booking.specialRequests && <p className="mt-3 text-sm text-stone-600">Request: {booking.specialRequests}</p>}
              <div className="mt-4 flex flex-wrap gap-2 border-t border-stone-100 pt-3">
                {booking.status === 'PENDING' && <>
                  <button onClick={() => perform('confirm', booking)} className="rounded bg-[#123D35] px-3 py-1.5 text-sm font-medium text-white">Confirm</button>
                  <button onClick={() => perform('reject', booking)} className="rounded border border-red-300 px-3 py-1.5 text-sm text-red-700">Reject</button>
                </>}
                {booking.status === 'CONFIRMED' && !booking.assignment && (
                  <button onClick={() => perform('assign', booking)} className="rounded bg-[#123D35] px-3 py-1.5 text-sm font-medium text-white">Assign room</button>
                )}
                {booking.status === 'CONFIRMED' && booking.assignment && !booking.assignment.checkedInAt && (
                  <button onClick={() => perform('check-in', booking)} className="rounded bg-[#123D35] px-3 py-1.5 text-sm font-medium text-white">Check in</button>
                )}
                {booking.status === 'CHECKED_IN' && booking.assignment && !booking.assignment.checkedOutAt && (
                  <button onClick={() => perform('check-out', booking)} className="rounded bg-[#123D35] px-3 py-1.5 text-sm font-medium text-white">Check out</button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
