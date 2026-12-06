import { useEffect, useState } from 'react';
import { Check, CheckCheck, DollarSign, FileText, Search, X } from 'lucide-react';
import {
  formatDateOnly,
  formatLkr,
  formatTimeOnly,
  getHallImageUrl,
  HALL_STATUS_STYLES,
  hallApi,
} from '../../api/hallApi';
import StaffHallVisitsPanel from '../../components/halls/StaffHallVisitsPanel';

const STATUS_OPTIONS = ['ALL', 'PENDING', 'CONFIRMED', 'REJECTED', 'CANCELLED', 'COMPLETED'];

const PAGE_TABS = [
  { id: 'reservations', label: 'Reservations' },
  { id: 'visits', label: 'Hall Visits' },
];

export default function ManageHallReservationsPage() {
  const [tab, setTab] = useState('reservations');
  return (
    <div className="space-y-5">
      <div className="inline-flex rounded-lg border border-stone-200 bg-white p-1">
        {PAGE_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-md px-4 py-1.5 text-sm font-semibold transition ${
              tab === t.id ? 'bg-royal-700 text-white' : 'text-stone-600 hover:bg-stone-100'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tab === 'visits' ? <StaffHallVisitsPanel /> : <HallReservationsPanel />}
    </div>
  );
}

function HallReservationsPanel() {
  const [reservations, setReservations] = useState([]);
  const [halls, setHalls] = useState([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [hallFilter, setHallFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [search, setSearch] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Modal states
  const [quoteModal, setQuoteModal] = useState(null);
  const [quoteForm, setQuoteForm] = useState({
    discountAmount: '0',
    totalPrice: '',
    guestCount: '',
    specialRequests: '',
  });

  const [rejectModal, setRejectModal] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');

  const [depositModal, setDepositModal] = useState(null);
  const [depositForm, setDepositForm] = useState({
    amount: '',
    paymentType: 'DEPOSIT',
    paymentMethod: 'BANK_TRANSFER',
    referenceNo: '',
    notes: '',
  });

  const now = new Date();
  const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;

  async function loadData() {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (statusFilter !== 'ALL') params.status = statusFilter;
      if (hallFilter) params.hallId = hallFilter;
      if (dateFilter) params.eventDate = dateFilter;
      if (search.trim()) params.search = search.trim();

      const [resList, hallsRes] = await Promise.all([
        hallApi.getAllReservations(params),
        hallApi.getHalls({ includeInactive: true }),
      ]);
      setReservations(resList.data?.data?.reservations || []);
      setHalls(hallsRes.data?.data?.halls || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load hall reservations.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, [statusFilter, hallFilter, dateFilter]);

  async function handleConfirm(item) {
    setError('');
    setNotice('');
    try {
      await hallApi.confirmReservation(item.id);
      setNotice(`Reservation ${item.reservationReference} confirmed.`);
      await loadData();
    } catch (err) {
      setError(
        err.response?.data?.message || 'Could not confirm reservation due to a scheduling conflict.'
      );
    }
  }

  async function handleComplete(item) {
    setError('');
    setNotice('');
    try {
      await hallApi.completeReservation(item.id);
      setNotice(`Reservation ${item.reservationReference} marked as completed.`);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not mark the reservation as completed.');
    }
  }

  function openQuoteModal(item) {
    setQuoteModal(item);
    setQuoteForm({
      discountAmount: String(item.discountAmount || '0'),
      totalPrice: '',
      guestCount: String(item.guestCount || ''),
      specialRequests: item.specialRequests || '',
    });
  }

  async function handleSaveQuotation(e) {
    e.preventDefault();
    if (!quoteModal) return;
    setError('');
    try {
      const trimmedOverride = String(quoteForm.totalPrice || '').trim();
      await hallApi.updateQuotation(quoteModal.id, {
        discountAmount: Number(quoteForm.discountAmount || 0),
        ...(trimmedOverride !== '' ? { totalPrice: Number(trimmedOverride) } : {}),
        guestCount: Number(quoteForm.guestCount),
        specialRequests: quoteForm.specialRequests,
      });
      setNotice(`Quotation updated for ${quoteModal.reservationReference}.`);
      setQuoteModal(null);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update quotation.');
    }
  }

  async function handleRejectSubmit(e) {
    e.preventDefault();
    if (!rejectModal) return;
    setError('');
    try {
      await hallApi.rejectReservation(rejectModal.id, rejectionReason);
      setNotice(`Reservation ${rejectModal.reservationReference} rejected.`);
      setRejectModal(null);
      setRejectionReason('');
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to reject reservation.');
    }
  }

  async function handleDepositSubmit(e) {
    e.preventDefault();
    if (!depositModal) return;
    setError('');
    try {
      const res = await hallApi.recordDeposit(depositModal.id, {
        amount: Number(depositForm.amount),
        paymentType: depositForm.paymentType,
        paymentMethod: depositForm.paymentMethod,
        referenceNo: depositForm.referenceNo,
        notes: depositForm.notes,
      });
      const result = res.data?.data || {};
      if (result.warning) {
        setError(result.warning);
      } else if (result.autoConfirmed) {
        setNotice(
          `Deposit recorded. ${depositModal.reservationReference} is now CONFIRMED and the date is locked.`
        );
      } else {
        setNotice(`Deposit recorded for ${depositModal.reservationReference}.`);
      }
      setDepositModal(null);
      setDepositForm({
        amount: '',
        paymentType: 'DEPOSIT',
        paymentMethod: 'BANK_TRANSFER',
        referenceNo: '',
        notes: '',
      });
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to record payment.');
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-stone-900">Manage Hall Reservations</h1>
        <p className="text-sm text-stone-600">
          Review event requests, prepare quotations, prevent overlapping slots, and record advance
          deposits.
        </p>
      </div>

      {/* Filters */}
      <div className="grid gap-3 rounded-lg border border-stone-200 bg-white p-4 md:grid-cols-4">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded border border-stone-300 px-3 py-2 text-sm"
        >
          {STATUS_OPTIONS.map((st) => (
            <option key={st} value={st}>
              Status: {st}
            </option>
          ))}
        </select>

        <select
          value={hallFilter}
          onChange={(e) => setHallFilter(e.target.value)}
          className="rounded border border-stone-300 px-3 py-2 text-sm"
        >
          <option value="">All Halls</option>
          {halls.map((h) => (
            <option key={h.id} value={h.id}>
              {h.name}
            </option>
          ))}
        </select>

        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="rounded border border-stone-300 px-3 py-2 text-sm"
        />

        <div className="flex gap-2">
          <input
            type="text"
            placeholder="Ref or customer..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded border border-stone-300 px-3 py-2 text-sm"
          />
          <button
            type="button"
            onClick={loadData}
            className="inline-flex items-center rounded bg-royal-700 px-3 py-2 text-white hover:bg-royal-800"
          >
            <Search className="h-4 w-4" />
          </button>
        </div>
      </div>

      {notice && (
        <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">
          {notice}
        </div>
      )}

      {error && (
        <div className="rounded-md border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="overflow-x-auto rounded-lg border border-stone-200 bg-white">
        <table className="w-full min-w-[960px] divide-y divide-stone-200 text-left text-sm">
          <thead className="bg-stone-900 text-xs uppercase text-stone-200">
            <tr>
              <th className="px-4 py-3">Ref &amp; Customer</th>
              <th className="px-4 py-3">Hall &amp; Event</th>
              <th className="px-4 py-3">Date &amp; Slot</th>
              <th className="px-4 py-3">Quotation / Paid</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-200">
            {loading ? (
              <tr>
                <td colSpan="6" className="px-4 py-8 text-center text-stone-500">
                  Loading hall reservations...
                </td>
              </tr>
            ) : reservations.length === 0 ? (
              <tr>
                <td colSpan="6" className="px-4 py-8 text-center text-stone-500">
                  No reservations match your filters.
                </td>
              </tr>
            ) : (
              reservations.map((item) => (
                <tr key={item.id} className="hover:bg-stone-50">
                  <td className="whitespace-nowrap px-4 py-3">
                    <div className="font-bold text-stone-900">{item.reservationReference}</div>
                    <div className="text-xs text-stone-600">
                      {item.customer?.firstName} {item.customer?.lastName}
                    </div>
                    <div className="text-xs text-stone-500">{item.customer?.phone}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <img
                        src={getHallImageUrl(item.hall)}
                        alt={item.hall?.name || 'Hall'}
                        onError={(e) => {
                          e.currentTarget.src = '/assets/halls/kings-court.jpg';
                        }}
                        className="h-11 w-16 shrink-0 rounded border border-stone-200 object-cover"
                      />
                      <div>
                        <div className="font-semibold text-stone-900">{item.hall?.name}</div>
                        <div className="text-xs text-stone-600">
                          {item.eventType} ({item.guestCount} guests)
                        </div>
                        {item.package && (
                          <div className="text-xs text-royal-800">{item.package.name}</div>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-xs text-stone-700">
                    <div className="font-semibold">{formatDateOnly(item.eventDate)}</div>
                    <div>
                      {formatTimeOnly(item.startTime)} - {formatTimeOnly(item.endTime)}
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-xs">
                    <div className="font-bold text-stone-900">{formatLkr(item.totalPrice)}</div>
                    <div className="text-emerald-700">Paid: {formatLkr(item.paidAmount)}</div>
                    <div className="text-royal-800">Bal: {formatLkr(item.remainingBalance)}</div>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                        HALL_STATUS_STYLES[item.status] || 'bg-stone-100'
                      }`}
                    >
                      {item.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1.5">
                      {item.status === 'PENDING' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleConfirm(item)}
                            className="inline-flex items-center gap-1 rounded bg-emerald-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-800"
                          >
                            <Check className="h-3.5 w-3.5" /> Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setRejectModal(item);
                              setRejectionReason('');
                            }}
                            className="inline-flex items-center gap-1 rounded bg-rose-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-800"
                          >
                            <X className="h-3.5 w-3.5" /> Reject
                          </button>
                        </>
                      )}

                      {item.status === 'CONFIRMED' &&
                        String(item.eventDate).slice(0, 10) <= todayIso && (
                          <button
                            type="button"
                            onClick={() => handleComplete(item)}
                            className="inline-flex items-center gap-1 rounded bg-sky-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-sky-800"
                          >
                            <CheckCheck className="h-3.5 w-3.5" /> Complete
                          </button>
                        )}

                      {item.status !== 'REJECTED' && item.status !== 'CANCELLED' && (
                        <>
                          <button
                            type="button"
                            onClick={() => openQuoteModal(item)}
                            className="inline-flex items-center gap-1 rounded border border-stone-300 bg-white px-2.5 py-1 text-xs font-semibold text-stone-700 hover:bg-stone-100"
                          >
                            <FileText className="h-3.5 w-3.5" /> Quote
                          </button>
                          <button
                            type="button"
                            onClick={() => setDepositModal(item)}
                            className="inline-flex items-center gap-1 rounded border border-royal-600 bg-royal-50 px-2.5 py-1 text-xs font-semibold text-royal-800 hover:bg-royal-100"
                          >
                            <DollarSign className="h-3.5 w-3.5" /> Deposit
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Quotation Modal */}
      {quoteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl">
            <h2 className="text-lg font-bold text-stone-900">
              Prepare Quotation ({quoteModal.reservationReference})
            </h2>
            <form onSubmit={handleSaveQuotation} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-stone-700">Guest Count</label>
                <input
                  type="number"
                  min="1"
                  max={quoteModal.hall?.capacity || 1000}
                  value={quoteForm.guestCount}
                  onChange={(e) => setQuoteForm({ ...quoteForm, guestCount: e.target.value })}
                  required
                  className="mt-1 w-full rounded border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700">
                  Discount Amount (LKR)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={quoteForm.discountAmount}
                  onChange={(e) => setQuoteForm({ ...quoteForm, discountAmount: e.target.value })}
                  className="mt-1 w-full rounded border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700">
                  Custom Total Price Override (LKR, Optional)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={quoteForm.totalPrice}
                  placeholder={`Leave blank to auto-calculate (${formatLkr(quoteModal.totalPrice)})`}
                  onChange={(e) => setQuoteForm({ ...quoteForm, totalPrice: e.target.value })}
                  className="mt-1 w-full rounded border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700">Notes</label>
                <textarea
                  rows="3"
                  value={quoteForm.specialRequests}
                  onChange={(e) => setQuoteForm({ ...quoteForm, specialRequests: e.target.value })}
                  className="mt-1 w-full rounded border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setQuoteModal(null)}
                  className="rounded border border-stone-300 px-4 py-2 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded bg-royal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-royal-800"
                >
                  Save Quotation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reject Modal */}
      {rejectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl">
            <h2 className="text-lg font-bold text-stone-900">
              Reject Reservation ({rejectModal.reservationReference})
            </h2>
            <form onSubmit={handleRejectSubmit} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-stone-700">
                  Rejection Reason
                </label>
                <textarea
                  rows="3"
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="Provide reason for customer notification..."
                  required
                  className="mt-1 w-full rounded border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setRejectModal(null)}
                  className="rounded border border-stone-300 px-4 py-2 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded bg-rose-700 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-800"
                >
                  Confirm Rejection
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Deposit Modal */}
      {depositModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl">
            <h2 className="text-lg font-bold text-stone-900">
              Record Payment ({depositModal.reservationReference})
            </h2>
            <form onSubmit={handleDepositSubmit} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-stone-700">Amount (LKR)</label>
                <input
                  type="number"
                  min="1"
                  step="0.01"
                  value={depositForm.amount}
                  onChange={(e) => setDepositForm({ ...depositForm, amount: e.target.value })}
                  required
                  className="mt-1 w-full rounded border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-stone-700">Payment Type</label>
                  <select
                    value={depositForm.paymentType}
                    onChange={(e) => setDepositForm({ ...depositForm, paymentType: e.target.value })}
                    className="mt-1 w-full rounded border border-stone-300 px-2.5 py-2 text-sm"
                  >
                    <option value="DEPOSIT">DEPOSIT</option>
                    <option value="PARTIAL">PARTIAL</option>
                    <option value="FULL">FULL</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-700">Method</label>
                  <select
                    value={depositForm.paymentMethod}
                    onChange={(e) =>
                      setDepositForm({ ...depositForm, paymentMethod: e.target.value })
                    }
                    className="mt-1 w-full rounded border border-stone-300 px-2.5 py-2 text-sm"
                  >
                    <option value="BANK_TRANSFER">BANK_TRANSFER</option>
                    <option value="CASH">CASH</option>
                    <option value="CARD">CARD</option>
                    <option value="ONLINE">ONLINE</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700">
                  Receipt / Slip Reference
                </label>
                <input
                  type="text"
                  value={depositForm.referenceNo}
                  onChange={(e) => setDepositForm({ ...depositForm, referenceNo: e.target.value })}
                  placeholder="e.g. SLIP-2026-0041"
                  className="mt-1 w-full rounded border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700">Notes</label>
                <input
                  type="text"
                  value={depositForm.notes}
                  onChange={(e) => setDepositForm({ ...depositForm, notes: e.target.value })}
                  className="mt-1 w-full rounded border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setDepositModal(null)}
                  className="rounded border border-stone-300 px-4 py-2 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded bg-royal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-royal-800"
                >
                  Record Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
