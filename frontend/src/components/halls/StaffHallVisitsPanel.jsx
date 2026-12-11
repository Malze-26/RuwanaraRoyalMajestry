import { useEffect, useState } from 'react';
import { CalendarClock, CalendarPlus, Check, Eye, UserCheck, UserX, X } from 'lucide-react';
import { HALL_VISIT_STATUS_STYLES, colomboDateIso, hallApi, hallVisitApi } from '../../api/hallApi';
import CreateReservationFromVisitModal from './CreateReservationFromVisitModal';

const STATUS_FILTERS = ['ALL', 'REQUESTED', 'CONFIRMED', 'VISITED', 'CANCELLED', 'NO_SHOW'];

/** Staff tab: hall viewing appointments. After a visit, staff create the customer's reservation from here. */
export default function StaffHallVisitsPanel() {
  const [visits, setVisits] = useState([]);
  const [halls, setHalls] = useState([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [hallFilter, setHallFilter] = useState('');
  const [upcomingOnly, setUpcomingOnly] = useState(true);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [rescheduling, setRescheduling] = useState(null);
  const [reserving, setReserving] = useState(null);
  const today = colomboDateIso(0);

  async function load() {
    setLoading(true);
    try {
      const params = {};
      if (statusFilter !== 'ALL') params.status = statusFilter;
      if (hallFilter) params.hallId = hallFilter;
      if (upcomingOnly) params.upcoming = 'true';
      const res = await hallVisitApi.getAllVisits(params);
      setVisits(res.data?.data?.visits || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load hall visits.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    hallApi
      .getHalls({ includeInactive: true })
      .then((res) => setHalls(res.data?.data?.halls || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    load();
  }, [statusFilter, hallFilter, upcomingOnly]);

  async function run(visit, action, successText) {
    setBusyId(visit.id);
    setError('');
    setNotice('');
    try {
      await action();
      setNotice(successText);
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Action failed.');
    } finally {
      setBusyId(null);
    }
  }

  function handleCancel(visit) {
    const reason = window.prompt(`Reason for cancelling ${visit.visitReference} (the customer will see this):`);
    if (!reason || !reason.trim()) return;
    run(visit, () => hallVisitApi.cancelVisitByStaff(visit.id, reason.trim()), `${visit.visitReference} cancelled.`);
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-stone-900">
          <Eye className="h-6 w-6 text-royal-700" /> Hall Visits
        </h1>
        <p className="text-sm text-stone-600">
          Customers book a free one-hour slot to come and see a hall, and it is confirmed straight away. Move
          or close each visit, and after the visit create the customer's reservation here.
        </p>
      </div>

      <div className="grid gap-3 rounded-lg border border-stone-200 bg-white p-4 md:grid-cols-3">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded border border-stone-300 px-3 py-2 text-sm"
        >
          {STATUS_FILTERS.map((st) => (
            <option key={st} value={st}>
              Status: {st.replace('_', ' ')}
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
        <label className="flex items-center gap-2 text-sm text-stone-700">
          <input type="checkbox" checked={upcomingOnly} onChange={(e) => setUpcomingOnly(e.target.checked)} />
          Today and upcoming only
        </label>
      </div>

      {notice && <div className="rounded-md bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">{notice}</div>}
      {error && <div className="rounded-md bg-rose-50 px-4 py-2.5 text-sm text-rose-700">{error}</div>}

      <div className="overflow-x-auto rounded-lg border border-stone-200 bg-white">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-stone-50 text-xs uppercase text-stone-500">
            <tr>
              <th className="px-4 py-3">Ref &amp; Customer</th>
              <th className="px-4 py-3">Hall</th>
              <th className="px-4 py-3">Visit Time</th>
              <th className="px-4 py-3">Notes</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-center text-stone-500">
                  Loading visits...
                </td>
              </tr>
            ) : visits.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-center text-stone-500">
                  No hall visits match these filters.
                </td>
              </tr>
            ) : (
              visits.map((visit) => {
                const date = String(visit.visitDate).slice(0, 10);
                const active = ['REQUESTED', 'CONFIRMED'].includes(visit.status);
                const happened = visit.status === 'CONFIRMED' && date <= today;
                const busy = busyId === visit.id;
                return (
                  <tr key={visit.id} className="align-top">
                    <td className="px-4 py-3">
                      <p className="text-xs font-bold tracking-wide text-stone-800">{visit.visitReference}</p>
                      <p className="font-medium text-stone-900">
                        {visit.customer?.firstName} {visit.customer?.lastName}
                      </p>
                      {(visit.contactPhone || visit.customer?.phone) && (
                        <a
                          href={`tel:${(visit.contactPhone || visit.customer?.phone).replace(/[\s-]/g, '')}`}
                          className="block text-xs font-semibold text-royal-700 hover:underline"
                        >
                          {visit.contactPhone || visit.customer?.phone}
                        </a>
                      )}
                      <p className="text-xs text-stone-500">{visit.customer?.user?.email}</p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-stone-800">{visit.hall?.name}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-stone-800">
                      <p>{date}</p>
                      <p className="text-xs text-stone-500">
                        {String(visit.startTime).slice(11, 16)} - {String(visit.endTime).slice(11, 16)}
                      </p>
                    </td>
                    <td className="max-w-xs px-4 py-3 text-xs text-stone-600">
                      {visit.customerNote && <p>Customer: {visit.customerNote}</p>}
                      {visit.staffNote && <p className="mt-1">Staff: {visit.staffNote}</p>}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                          HALL_VISIT_STATUS_STYLES[visit.status] || ''
                        }`}
                      >
                        {visit.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        {visit.status === 'REQUESTED' && (
                          <ActionButton
                            disabled={busy}
                            className="bg-emerald-600 text-white hover:bg-emerald-700"
                            onClick={() =>
                              run(visit, () => hallVisitApi.confirmVisit(visit.id), `${visit.visitReference} confirmed.`)
                            }
                          >
                            <Check className="h-3.5 w-3.5" /> Confirm
                          </ActionButton>
                        )}
                        {active && (
                          <ActionButton
                            disabled={busy}
                            className="border border-stone-300 text-stone-700 hover:bg-stone-50"
                            onClick={() => setRescheduling(visit)}
                          >
                            <CalendarClock className="h-3.5 w-3.5" /> Reschedule
                          </ActionButton>
                        )}
                        {happened && (
                          <>
                            <ActionButton
                              disabled={busy}
                              className="bg-sky-600 text-white hover:bg-sky-700"
                              onClick={() =>
                                run(
                                  visit,
                                  () => hallVisitApi.recordOutcome(visit.id, 'VISITED'),
                                  `${visit.visitReference} marked as visited.`
                                )
                              }
                            >
                              <UserCheck className="h-3.5 w-3.5" /> Visited
                            </ActionButton>
                            <ActionButton
                              disabled={busy}
                              className="border border-rose-200 text-rose-700 hover:bg-rose-50"
                              onClick={() =>
                                run(
                                  visit,
                                  () => hallVisitApi.recordOutcome(visit.id, 'NO_SHOW'),
                                  `${visit.visitReference} marked as no-show.`
                                )
                              }
                            >
                              <UserX className="h-3.5 w-3.5" /> No-show
                            </ActionButton>
                          </>
                        )}
                        {['CONFIRMED', 'VISITED'].includes(visit.status) && (
                          <ActionButton
                            disabled={busy}
                            className="bg-royal-700 text-white hover:bg-royal-800"
                            onClick={() => setReserving(visit)}
                          >
                            <CalendarPlus className="h-3.5 w-3.5" /> Create Reservation
                          </ActionButton>
                        )}
                        {active && (
                          <ActionButton
                            disabled={busy}
                            className="border border-rose-200 text-rose-700 hover:bg-rose-50"
                            onClick={() => handleCancel(visit)}
                          >
                            <X className="h-3.5 w-3.5" /> Cancel
                          </ActionButton>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {reserving && (
        <CreateReservationFromVisitModal
          visit={reserving}
          onClose={() => setReserving(null)}
          onCreated={async (text) => {
            setReserving(null);
            setNotice(text);
            await load();
          }}
        />
      )}

      {rescheduling && (
        <RescheduleModal
          visit={rescheduling}
          onClose={() => setRescheduling(null)}
          onSaved={async (text) => {
            setRescheduling(null);
            setNotice(text);
            await load();
          }}
        />
      )}
    </div>
  );
}

function ActionButton({ className, children, ...props }) {
  return (
    <button
      type="button"
      className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-semibold disabled:opacity-50 ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

function RescheduleModal({ visit, onClose, onSaved }) {
  const [visitDate, setVisitDate] = useState(String(visit.visitDate).slice(0, 10));
  const [slots, setSlots] = useState([]);
  const [startTime, setStartTime] = useState('');
  const [staffNote, setStaffNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const currentStart = String(visit.startTime).slice(11, 16);
  const sameDay = visitDate === String(visit.visitDate).slice(0, 10);

  useEffect(() => {
    if (!visitDate) return;
    setStartTime('');
    hallVisitApi
      .getSlots(visit.hallId, visitDate)
      .then((res) => setSlots(res.data?.data?.slots || []))
      .catch((err) => setError(err.response?.data?.message || 'Could not load times.'));
  }, [visitDate, visit.hallId]);

  async function handleSave(e) {
    e.preventDefault();
    if (!startTime) {
      setError('Pick a new time.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await hallVisitApi.rescheduleVisit(visit.id, { visitDate, startTime, staffNote: staffNote || undefined });
      await onSaved(`${visit.visitReference} moved to ${visitDate} ${startTime} and confirmed.`);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not reschedule.');
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <form onSubmit={handleSave} className="w-full max-w-md space-y-3 rounded-lg bg-white p-5 shadow-xl">
        <h2 className="text-lg font-bold text-stone-900">Reschedule {visit.visitReference}</h2>
        <p className="text-xs text-stone-600">
          {visit.hall?.name} · now {String(visit.visitDate).slice(0, 10)} at {currentStart}
        </p>
        <div>
          <label className="block text-xs font-semibold text-stone-700">New date</label>
          <input
            type="date"
            min={colomboDateIso(1)}
            max={colomboDateIso(90)}
            value={visitDate}
            onChange={(e) => setVisitDate(e.target.value)}
            className="mt-1 w-full rounded border border-stone-300 px-3 py-1.5 text-sm"
          />
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          {slots.map((slot) => {
            const isCurrent = sameDay && slot.startTime === currentStart;
            const free = slot.available || isCurrent;
            return (
              <button
                key={slot.startTime}
                type="button"
                disabled={!free}
                title={isCurrent ? 'Current time' : slot.reason || ''}
                onClick={() => setStartTime(slot.startTime)}
                className={`rounded border px-1 py-1.5 text-xs font-semibold ${
                  startTime === slot.startTime
                    ? 'border-royal-700 bg-royal-700 text-white'
                    : free
                    ? 'border-stone-300 text-stone-700 hover:border-royal-400'
                    : 'cursor-not-allowed border-stone-200 bg-stone-100 text-stone-400 line-through'
                }`}
              >
                {slot.startTime}
              </button>
            );
          })}
        </div>
        <textarea
          rows={2}
          value={staffNote}
          onChange={(e) => setStaffNote(e.target.value)}
          placeholder="Note for the customer (optional)"
          className="w-full rounded border border-stone-300 px-3 py-1.5 text-sm"
        />
        {error && <p className="rounded bg-rose-50 px-3 py-2 text-xs text-rose-700">{error}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded border border-stone-300 px-4 py-2 text-xs font-semibold">
            Close
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded bg-royal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-royal-800 disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save & Confirm'}
          </button>
        </div>
      </form>
    </div>
  );
}
