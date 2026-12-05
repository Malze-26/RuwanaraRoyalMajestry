import { useEffect, useState } from 'react';
import axiosClient from '../../api/axiosClient';

const INITIAL_FORM = {
  roomBookingId: '',
  amount: '',
  paymentType: 'DEPOSIT',
  paymentMethod: 'CASH',
  referenceNo: '',
  notes: '',
};

function formatAmount(value) {
  return `LKR ${Number(value).toLocaleString('en-LK', { minimumFractionDigits: 2 })}`;
}

export default function ManagePayments() {
  const [bookings, setBookings] = useState([]);
  const [payments, setPayments] = useState([]);
  const [form, setForm] = useState(INITIAL_FORM);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [saving, setSaving] = useState(false);

  async function loadData() {
    setError('');
    try {
      const [bookingResponse, paymentResponse] = await Promise.all([
        axiosClient.get('/room-bookings'),
        axiosClient.get('/payments'),
      ]);
      setBookings(bookingResponse.data.data || []);
      setPayments(paymentResponse.data.data || []);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not load payment data.');
    }
  }

  useEffect(() => { loadData(); }, []);

  async function submit(event) {
    event.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);
    try {
      await axiosClient.post('/payments', {
        ...form,
        roomBookingId: Number(form.roomBookingId),
      });
      setForm(INITIAL_FORM);
      setSuccess('Payment recorded successfully.');
      await loadData();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not record this payment.');
    } finally {
      setSaving(false);
    }
  }

  const payableBookings = bookings.filter((booking) => ['CONFIRMED', 'CHECKED_IN', 'CHECKED_OUT'].includes(booking.status));

  return (
    <div>
      <h1 className="text-2xl font-bold text-stone-900">Record payments</h1>
      <p className="mt-1 text-sm text-stone-600">Record deposits or partial/full payments and view recent transactions.</p>
      {error && <p role="alert" className="mt-4 rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {success && <p role="status" className="mt-4 rounded-md bg-emerald-50 p-3 text-sm text-emerald-800">{success}</p>}

      <form onSubmit={submit} className="mt-5 grid gap-4 rounded-lg border border-stone-200 bg-white p-4 sm:grid-cols-2">
        <label className="text-sm font-medium text-stone-700 sm:col-span-2">
          Room booking
          <select required value={form.roomBookingId} onChange={(event) => setForm({ ...form, roomBookingId: event.target.value })} className="mt-1 block w-full rounded-md border border-stone-300 px-3 py-2">
            <option value="">Select a confirmed booking</option>
            {payableBookings.map((booking) => (
              <option key={booking.id} value={booking.id}>
                {booking.bookingReference} · {booking.customer?.firstName} {booking.customer?.lastName} · {formatAmount(booking.totalPrice)}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium text-stone-700">
          Amount (LKR)
          <input required min="0.01" step="0.01" type="number" value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} className="mt-1 block w-full rounded-md border border-stone-300 px-3 py-2" />
        </label>
        <label className="text-sm font-medium text-stone-700">
          Payment type
          <select value={form.paymentType} onChange={(event) => setForm({ ...form, paymentType: event.target.value })} className="mt-1 block w-full rounded-md border border-stone-300 px-3 py-2">
            <option value="DEPOSIT">Deposit</option><option value="PARTIAL">Partial</option><option value="FULL">Full</option>
          </select>
        </label>
        <label className="text-sm font-medium text-stone-700">
          Method
          <select value={form.paymentMethod} onChange={(event) => setForm({ ...form, paymentMethod: event.target.value })} className="mt-1 block w-full rounded-md border border-stone-300 px-3 py-2">
            <option value="CASH">Cash</option><option value="CARD">Card</option><option value="BANK_TRANSFER">Bank transfer</option><option value="ONLINE">Online</option>
          </select>
        </label>
        <label className="text-sm font-medium text-stone-700">
          Reference number (optional)
          <input maxLength="80" value={form.referenceNo} onChange={(event) => setForm({ ...form, referenceNo: event.target.value })} className="mt-1 block w-full rounded-md border border-stone-300 px-3 py-2" />
        </label>
        <label className="text-sm font-medium text-stone-700 sm:col-span-2">
          Notes (optional)
          <textarea rows="2" maxLength="2000" value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} className="mt-1 block w-full rounded-md border border-stone-300 px-3 py-2" />
        </label>
        <div className="sm:col-span-2">
          <button disabled={saving} className="rounded-md bg-[#123D35] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{saving ? 'Saving…' : 'Record payment'}</button>
        </div>
      </form>

      <h2 className="mt-8 font-semibold text-stone-900">Recent payments</h2>
      <div className="mt-3 space-y-3">
        {!payments.length && <p className="text-sm text-stone-600">No payments recorded.</p>}
        {payments.map((payment) => (
          <article key={payment.id} className="flex flex-wrap justify-between gap-2 rounded-lg border border-stone-200 bg-white p-4 text-sm">
            <div>
              <p className="font-medium text-stone-900">
                {payment.customer?.firstName} {payment.customer?.lastName} · {payment.roomBooking?.bookingReference || payment.hallReservation?.reservationReference}
              </p>
              <p className="mt-1 text-stone-600">{payment.paymentType} · {payment.paymentMethod} · {new Date(payment.paidAt).toLocaleDateString()}</p>
            </div>
            <p className="font-semibold text-stone-900">{formatAmount(payment.amount)}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
