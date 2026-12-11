import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { hallApi } from '../../api/hallApi';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MAX_MONTHS_AHEAD = 12;

function monthStart(iso) {
  return `${iso.slice(0, 7)}-01`;
}

function addMonths(firstOfMonth, n) {
  const d = new Date(`${firstOfMonth}T00:00:00.000Z`);
  d.setUTCMonth(d.getUTCMonth() + n);
  return d.toISOString().slice(0, 10);
}

function daysInMonth(firstOfMonth) {
  const d = new Date(`${firstOfMonth}T00:00:00.000Z`);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
}

function blanksBefore(firstOfMonth) {
  return (new Date(`${firstOfMonth}T00:00:00.000Z`).getUTCDay() + 6) % 7;
}

const SLOT_STYLES = {
  AVAILABLE: 'border-emerald-300 bg-white text-emerald-800 hover:bg-emerald-50',
  BOOKED: 'cursor-not-allowed border-rose-200 bg-rose-100 text-rose-400 line-through',
  ON_HOLD: 'cursor-not-allowed border-amber-200 bg-amber-100 text-amber-700',
  PAST: 'cursor-not-allowed border-transparent bg-transparent text-stone-300',
};

const SLOT_TITLES = {
  BOOKED: 'Already booked',
  ON_HOLD: 'Another guest is paying for this session',
  PAST: 'Not bookable',
};

/**
 * Month calendar for one hall. Every day shows its Day and Night sessions:
 * free ones can be picked, booked ones are crossed out.
 */
export default function HallSlotCalendar({ hallId, todayIso, selectedDate, selectedSlotId, onSelect, refreshKey = 0 }) {
  const firstMonth = monthStart(todayIso);
  const lastMonth = addMonths(firstMonth, MAX_MONTHS_AHEAD - 1);

  const [viewMonth, setViewMonth] = useState(monthStart(selectedDate || todayIso));
  const [calendar, setCalendar] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (selectedDate) setViewMonth(monthStart(selectedDate));
  }, [selectedDate]);

  useEffect(() => {
    if (!hallId) return undefined;
    let active = true;
    setLoading(true);
    setError('');
    hallApi
      .getSlotCalendar(hallId, { from: viewMonth, days: daysInMonth(viewMonth) })
      .then((res) => active && setCalendar(res.data?.data || null))
      .catch((err) => active && setError(err.response?.data?.message || 'Could not load the hall calendar.'))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [hallId, viewMonth, refreshKey]);

  const slotDefs = calendar?.slotDefinitions || [];
  const shortLabel = (slotId) => (slotId === 'DAY' ? 'Day' : slotId === 'NIGHT' ? 'Night' : slotId);
  const monthName = new Date(`${viewMonth}T00:00:00.000Z`).toLocaleDateString('en-GB', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });

  return (
    <div>
      <div className="flex items-center justify-between">
        <button
          type="button"
          aria-label="Previous month"
          disabled={viewMonth <= firstMonth}
          onClick={() => setViewMonth((m) => addMonths(m, -1))}
          className="rounded border border-stone-300 p-1.5 text-stone-700 hover:bg-stone-100 disabled:opacity-30"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <p className="text-sm font-semibold text-hotel-emerald">{monthName}</p>
        <button
          type="button"
          aria-label="Next month"
          disabled={viewMonth >= lastMonth}
          onClick={() => setViewMonth((m) => addMonths(m, 1))}
          className="rounded border border-stone-300 p-1.5 text-stone-700 hover:bg-stone-100 disabled:opacity-30"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {error && <p className="mt-3 rounded bg-rose-50 px-3 py-2 text-xs text-rose-700">{error}</p>}

      <div className={`mt-3 ${loading ? 'opacity-60' : ''}`}>
        <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-stone-500">
          {WEEKDAYS.map((w) => (
            <span key={w}>{w}</span>
          ))}
        </div>
        <div className="mt-1 grid grid-cols-7 gap-1">
          {Array.from({ length: blanksBefore(viewMonth) }).map((_, i) => (
            <span key={`blank-${i}`} />
          ))}
          {(calendar?.from === viewMonth ? calendar.dates : []).map((day) => (
            <div
              key={day.date}
              className={`rounded border p-1 ${
                day.date === selectedDate ? 'border-royal-700 bg-royal-50' : 'border-stone-200 bg-stone-50'
              }`}
            >
              <p className="text-center text-xs font-semibold text-stone-700">{Number(day.date.slice(8, 10))}</p>
              <div className="mt-0.5 space-y-0.5">
                {day.slots.map((slot) => {
                  const picked = day.date === selectedDate && slot.id === selectedSlotId;
                  return (
                    <button
                      key={slot.id}
                      type="button"
                      disabled={slot.status !== 'AVAILABLE'}
                      title={SLOT_TITLES[slot.status] || `Book the ${shortLabel(slot.id).toLowerCase()} session`}
                      onClick={() => onSelect(day.date, slotDefs.find((s) => s.id === slot.id))}
                      className={`block w-full rounded border px-0.5 py-0.5 text-[10px] font-semibold leading-tight transition ${
                        picked ? 'border-royal-700 bg-royal-700 text-white' : SLOT_STYLES[slot.status]
                      }`}
                    >
                      {shortLabel(slot.id)}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-[11px] text-stone-600">
        {slotDefs.map((s) => (
          <span key={s.id}>
            <strong>{shortLabel(s.id)}</strong> {s.startTime}–{s.endTime}
          </span>
        ))}
      </div>
      <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1.5 text-[11px] text-stone-600">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded border border-emerald-300 bg-white" /> Free
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded bg-rose-100" /> Booked
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded bg-amber-100" /> Another guest is paying
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded bg-royal-700" /> Your choice
        </span>
      </div>
    </div>
  );
}
