import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import axiosClient from '../../api/axiosClient';
import { useAuth } from '../../hooks/useAuth';

export default function RoomBookingPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, loading, user } = useAuth();
  const [form, setForm] = useState({
    checkInDate: '',
    checkOutDate: '',
    guestCount: '1',
    specialRequests: '',
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError('');
    setSaving(true);
    try {
      await axiosClient.post('/room-bookings', {
        ...form,
        roomId: Number(id),
        guestCount: Number(form.guestCount),
      });
      navigate('/customer/room-bookings');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not submit the booking request.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="mx-auto max-w-2xl px-4 py-10">
      <div className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
        <p className="text-sm font-semibold uppercase tracking-wide text-[#123D35]">Room reservation</p>
        <h1 className="mt-2 text-2xl font-bold text-stone-900">Request a room booking</h1>
        <p className="mt-2 text-sm text-stone-600">Room #{id}. Your request will remain pending until hotel staff confirm it.</p>

        {loading ? (
          <p className="mt-6 text-sm text-stone-600">Checking your account…</p>
        ) : !isAuthenticated ? (
          <div className="mt-6 rounded-lg bg-amber-50 p-4 text-sm text-amber-900">
            Please <Link className="font-semibold underline" to="/login" state={{ from: `/rooms/${id}/book` }}>log in</Link> with a customer account before booking.
          </div>
        ) : user?.role?.name !== 'CUSTOMER' ? (
          <p className="mt-6 rounded-lg bg-amber-50 p-4 text-sm text-amber-900">Room bookings can only be made from a customer account.</p>
        ) : (
          <form className="mt-6 space-y-4" onSubmit={submit}>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-medium text-stone-700">
                Check-in
                <input
                  required
                  type="date"
                  value={form.checkInDate}
                  onChange={(event) => setForm({ ...form, checkInDate: event.target.value })}
                  className="mt-1 block w-full rounded-md border border-stone-300 px-3 py-2"
                />
              </label>
              <label className="block text-sm font-medium text-stone-700">
                Check-out
                <input
                  required
                  type="date"
                  value={form.checkOutDate}
                  onChange={(event) => setForm({ ...form, checkOutDate: event.target.value })}
                  className="mt-1 block w-full rounded-md border border-stone-300 px-3 py-2"
                />
              </label>
            </div>
            <label className="block text-sm font-medium text-stone-700">
              Number of guests
              <input
                required
                min="1"
                type="number"
                value={form.guestCount}
                onChange={(event) => setForm({ ...form, guestCount: event.target.value })}
                className="mt-1 block w-full rounded-md border border-stone-300 px-3 py-2"
              />
            </label>
            <label className="block text-sm font-medium text-stone-700">
              Special requests (optional)
              <textarea
                rows="3"
                maxLength="2000"
                value={form.specialRequests}
                onChange={(event) => setForm({ ...form, specialRequests: event.target.value })}
                className="mt-1 block w-full rounded-md border border-stone-300 px-3 py-2"
              />
            </label>
            {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
            <button
              type="submit"
              disabled={saving}
              className="rounded-md bg-[#123D35] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#26332F] disabled:opacity-60"
            >
              {saving ? 'Submitting…' : 'Submit booking request'}
            </button>
          </form>
        )}
      </div>
    </section>
  );
}
