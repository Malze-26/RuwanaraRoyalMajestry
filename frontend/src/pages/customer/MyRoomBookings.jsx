import { useCallback, useEffect, useState } from 'react';
import axiosClient from '../../api/axiosClient';

function formatAmount(value) {
  return `LKR ${Number(value).toLocaleString('en-LK', { minimumFractionDigits: 2 })}`;
}

export default function MyRoomBookings() {
  const [bookings, setBookings] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const loadBookings = useCallback(async () => {
    setError('');
    try {
      const response = await axiosClient.get('/room-bookings/my');
      setBookings(response.data.data || []);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not load your room bookings.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  async function cancelBooking(id) {
    setError('');
    try {
      await axiosClient.patch(`/room-bookings/${id}/cancel`);
      await loadBookings();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not cancel this booking.');
    }
  }

  if (loading) return <p className="text-sm text-stone-600">Loading room bookings…</p>;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">My room bookings</h1>
          <p className="mt-1 text-sm text-stone-600">View booking status and outstanding amounts.</p>
        </div>
      </div>
      {error && <p role="alert" className="mt-4 rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {!bookings.length ? (
        <p className="mt-6 rounded-lg bg-stone-50 p-5 text-sm text-stone-600">You do not have any room bookings yet.</p>
      ) : (
        <div className="mt-5 space-y-4">
          {bookings.map((booking) => (
            <article key={booking.id} className="rounded-lg border border-stone-200 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-semibold text-stone-900">{booking.room?.title || 'Room'} · {booking.bookingReference}</h2>
                  <p className="mt-1 text-sm text-stone-600">Room {booking.room?.roomNumber} · {booking.guestCount} guest(s)</p>
                  <p className="mt-1 text-sm text-stone-600">
                    {new Date(booking.checkInDate).toLocaleDateString()} – {new Date(booking.checkOutDate).toLocaleDateString()}
                  </p>
                </div>
                <span className="rounded-full bg-stone-100 px-3 py-1 text-xs font-semibold text-stone-700">{booking.status.replaceAll('_', ' ')}</span>
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 pt-3">
                <p className="text-sm text-stone-700">Total: <strong>{formatAmount(booking.totalPrice)}</strong></p>
                {booking.rejectionReason && <p className="text-sm text-red-700">Reason: {booking.rejectionReason}</p>}
                {['PENDING', 'CONFIRMED'].includes(booking.status) && (
                  <button
                    type="button"
                    onClick={() => cancelBooking(booking.id)}
                    className="rounded border border-stone-300 px-3 py-1.5 text-sm text-stone-700 hover:bg-stone-50"
                  >
                    Cancel booking
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
