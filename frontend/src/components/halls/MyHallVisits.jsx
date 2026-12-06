import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarClock, Eye, XCircle } from 'lucide-react';
import { HALL_VISIT_STATUS_STYLES, colomboDateIso, hallVisitApi } from '../../api/hallApi';

/** Customer's booked hall visits, shown above their reservations. */
export default function MyHallVisits() {
  const [visits, setVisits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const today = colomboDateIso(0);

  async function load() {
    try {
      const res = await hallVisitApi.getMyVisits();
      setVisits(res.data?.data?.visits || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load your hall visits.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCancel(visit) {
    if (!window.confirm(`Cancel your visit ${visit.visitReference}?`)) return;
    setError('');
    setMessage('');
    try {
      await hallVisitApi.cancelMyVisit(visit.id);
      setMessage(`Visit ${visit.visitReference} cancelled.`);
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not cancel the visit.');
    }
  }

  return (
    <section className="mt-6 rounded-lg border border-stone-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold text-stone-900">
            <Eye className="h-4 w-4 text-royal-700" /> My Hall Visits
          </h2>
          <p className="mt-0.5 text-xs text-stone-600">
            Come and see a hall first, then send your reservation request.
          </p>
        </div>
        <Link
          to="/halls"
          className="rounded-md border border-royal-700 px-3 py-1.5 text-xs font-semibold text-royal-700 hover:bg-royal-50"
        >
          Book a Visit
        </Link>
      </div>

      {message && <p className="mt-3 rounded bg-emerald-50 px-3 py-2 text-xs text-emerald-800">{message}</p>}
      {error && <p className="mt-3 rounded bg-rose-50 px-3 py-2 text-xs text-rose-700">{error}</p>}

      {loading ? (
        <div className="mt-4 h-16 animate-pulse rounded bg-stone-100" />
      ) : visits.length === 0 ? (
        <p className="mt-4 text-sm text-stone-500">You have not booked any hall visits yet.</p>
      ) : (
        <ul className="mt-4 divide-y divide-stone-100">
          {visits.map((visit) => {
            const date = String(visit.visitDate).slice(0, 10);
            const canCancel = ['REQUESTED', 'CONFIRMED'].includes(visit.status) && date >= today;
            return (
              <li key={visit.id} className="flex flex-wrap items-start justify-between gap-3 py-3">
                <div className="text-sm">
                  <p className="font-semibold text-stone-900">
                    {visit.hall?.name}{' '}
                    <span className="font-mono text-xs font-normal text-stone-500">{visit.visitReference}</span>
                  </p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-xs text-stone-600">
                    <CalendarClock className="h-3.5 w-3.5" />
                    {date} · {String(visit.startTime).slice(11, 16)} - {String(visit.endTime).slice(11, 16)}
                  </p>
                  {visit.staffNote && (
                    <p className="mt-1 text-xs text-stone-700">
                      <strong>From the hotel:</strong> {visit.staffNote}
                    </p>
                  )}
                  {visit.status === 'VISITED' && (
                    <Link
                      to={`/halls/${visit.hall?.id}`}
                      className="mt-1 inline-block text-xs font-semibold text-royal-700 underline"
                    >
                      Ready? Send your reservation request
                    </Link>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                      HALL_VISIT_STATUS_STYLES[visit.status] || ''
                    }`}
                  >
                    {visit.status.replace('_', ' ')}
                  </span>
                  {canCancel && (
                    <button
                      type="button"
                      onClick={() => handleCancel(visit)}
                      className="inline-flex items-center gap-1 rounded-md border border-rose-200 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                    >
                      <XCircle className="h-3.5 w-3.5" /> Cancel
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
