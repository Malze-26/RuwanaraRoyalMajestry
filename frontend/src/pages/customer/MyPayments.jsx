import { useEffect, useState } from 'react';
import axiosClient from '../../api/axiosClient';

function formatAmount(value) {
  return `LKR ${Number(value).toLocaleString('en-LK', { minimumFractionDigits: 2 })}`;
}

export default function MyPayments() {
  const [result, setResult] = useState({ payments: [], balances: [] });
  const [error, setError] = useState('');

  useEffect(() => {
    axiosClient.get('/payments/my')
      .then((response) => setResult(response.data.data || { payments: [], balances: [] }))
      .catch((requestError) => setError(requestError.response?.data?.message || 'Could not load payment history.'));
  }, []);

  return (
    <div>
      <h1 className="text-2xl font-bold text-stone-900">My payments</h1>
      <p className="mt-1 text-sm text-stone-600">Payment records and the balance for each reservation.</p>
      {error && <p role="alert" className="mt-4 rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <h2 className="mt-6 font-semibold text-stone-900">Outstanding balances</h2>
      {!result.balances.length ? (
        <p className="mt-2 text-sm text-stone-600">No bookings or reservations to show.</p>
      ) : (
        <div className="mt-3 overflow-x-auto rounded-lg border border-stone-200">
          <table className="w-full text-left text-sm">
            <thead className="bg-stone-50 text-stone-600">
              <tr><th className="px-4 py-3">Reference</th><th className="px-4 py-3">Total</th><th className="px-4 py-3">Paid</th><th className="px-4 py-3">Balance</th></tr>
            </thead>
            <tbody>
              {result.balances.map((item) => (
                <tr key={`${item.reference}-${item.id}`} className="border-t border-stone-100">
                  <td className="px-4 py-3 font-medium">{item.reference}</td>
                  <td className="px-4 py-3">{formatAmount(item.total)}</td>
                  <td className="px-4 py-3">{formatAmount(item.paid)}</td>
                  <td className="px-4 py-3">{formatAmount(item.balance)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h2 className="mt-8 font-semibold text-stone-900">Payment history</h2>
      {!result.payments.length ? (
        <p className="mt-2 text-sm text-stone-600">No payments recorded.</p>
      ) : (
        <div className="mt-3 space-y-3">
          {result.payments.map((payment) => (
            <article key={payment.id} className="flex flex-wrap justify-between gap-2 rounded-lg border border-stone-200 p-4 text-sm">
              <div>
                <p className="font-medium text-stone-900">
                  {payment.roomBooking?.bookingReference || payment.hallReservation?.reservationReference || 'Reservation payment'}
                </p>
                <p className="mt-1 text-stone-600">{payment.paymentType} · {payment.paymentMethod} · {new Date(payment.paidAt).toLocaleDateString()}</p>
              </div>
              <p className="font-semibold text-stone-900">{formatAmount(payment.amount)}</p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
