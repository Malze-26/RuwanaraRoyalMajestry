import { useEffect, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import bookingApi, { addDaysIso, formatUtcDate, todayIsoUtc } from '../../api/bookingApi';

const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
const MAX_MONTHS_AHEAD = 11;

function monthStart(iso) {
  return `${iso.slice(0, 7)}-01`;
}

function addMonths(firstOfMonth, n) {
  const d = new Date(`${firstOfMonth}T00:00:00.000Z`);
  d.setUTCMonth(d.getUTCMonth() + n);
  return d.toISOString().slice(0, 10);
}

function monthLabel(firstOfMonth) {
  return new Date(`${firstOfMonth}T00:00:00.000Z`).toLocaleDateString('en-GB', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

/** Cells for one month, Monday first: null for the blanks before day 1. */
function monthCells(firstOfMonth) {
  const d = new Date(`${firstOfMonth}T00:00:00.000Z`);
  const blanks = (d.getUTCDay() + 6) % 7;
  const days = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  const cells = Array(blanks).fill(null);
  for (let i = 0; i < days; i += 1) cells.push(addDaysIso(firstOfMonth, i));
  return cells;
}

/**
 * Two-month calendar for one room. Booked nights are crossed out, nights another guest
 * is paying for are amber. Tap a free check-in date, then a check-out date.
 */
export default function RoomAvailabilityCalendar({ roomId, checkInDate, checkOutDate, onSelectRange, refreshKey = 0 }) {
  const today = todayIsoUtc();
  const firstMonth = monthStart(today);
  const lastMonth = addMonths(firstMonth, MAX_MONTHS_AHEAD - 1);

  const [viewMonth, setViewMonth] = useState(monthStart(checkInDate || today));
  const [booked, setBooked] = useState(() => new Set());
  const [held, setHeld] = useState(() => new Set());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [pendingStart, setPendingStart] = useState(null);
  const [hint, setHint] = useState('');

  // Keep the calendar on the stay the guest typed in the date boxes.
  useEffect(() => {
    if (!checkInDate) return;
    const m = monthStart(checkInDate);
    setViewMonth((current) => (m < current || m > addMonths(current, 1) ? m : current));
  }, [checkInDate]);

  useEffect(() => {
    if (!roomId) return undefined;
    let active = true;
    setLoading(true);
    setError('');
    bookingApi
      .getBookedDates({ roomId, from: viewMonth, to: addMonths(viewMonth, 2) })
      .then((data) => {
        if (!active) return;
        setBooked(new Set(data?.bookedNights || []));
        setHeld(new Set(data?.heldNights || []));
      })
      .catch((err) => active && setError(err.response?.data?.message || 'Could not load the calendar.'))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [roomId, viewMonth, refreshKey]);

  const isTaken = (day) => booked.has(day) || held.has(day);

  function handlePick(day) {
    if (day < today) return;
    if (!pendingStart || day <= pendingStart) {
      if (isTaken(day)) {
        setHint('That night is already taken. Pick a free date for check-in.');
        return;
      }
      setPendingStart(day);
      setHint(`Check-in ${formatUtcDate(day)}. Now tap your check-out date.`);
      return;
    }
    // Every night from check-in to the night before check-out must be free.
    for (let night = pendingStart; night < day; night = addDaysIso(night, 1)) {
      if (isTaken(night)) {
        setHint(`The night of ${formatUtcDate(night)} is already taken. Pick an earlier check-out, or other dates.`);
        return;
      }
    }
    onSelectRange(pendingStart, day);
    setPendingStart(null);
    setHint('');
  }

  function dayClass(day) {
    const inStay = !pendingStart && checkInDate && checkOutDate && day >= checkInDate && day < checkOutDate;
    const isCheckout = !pendingStart && day === checkOutDate;
    if (day < today) return 'cursor-default text-[#26332F]/25';
    // Taken nights always show as taken, even inside the stay typed in the date boxes.
    if (booked.has(day)) return `bg-rose-100 text-rose-400 line-through ${inStay ? 'ring-2 ring-rose-400' : ''}`;
    if (held.has(day)) return `bg-amber-100 text-amber-700 ${inStay ? 'ring-2 ring-amber-400' : ''}`;
    if (day === pendingStart || (inStay && day === checkInDate)) {
      return 'bg-[#123D35] font-bold text-white';
    }
    if (inStay) return 'bg-[#123D35]/80 font-semibold text-white';
    if (isCheckout) return 'border-2 border-[#123D35] font-semibold text-[#123D35]';
    return 'bg-white text-[#26332F] hover:bg-emerald-50 hover:text-emerald-800';
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-sm font-bold text-[#123D35]">
          <CalendarDays className="h-4 w-4 text-[#C5A46D]" />
          Availability Calendar
        </h3>
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Previous month"
            disabled={viewMonth <= firstMonth}
            onClick={() => setViewMonth((m) => addMonths(m, -1))}
            className="rounded-lg border border-[#E8E2D6] p-1.5 text-[#123D35] hover:bg-[#F7F4ED] disabled:opacity-30"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="Next month"
            disabled={viewMonth >= lastMonth}
            onClick={() => setViewMonth((m) => addMonths(m, 1))}
            className="rounded-lg border border-[#E8E2D6] p-1.5 text-[#123D35] hover:bg-[#F7F4ED] disabled:opacity-30"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
      <p className="mt-1 text-xs text-[#26332F]/70">
        Tap your check-in date, then your check-out date. Crossed-out nights are already booked.
      </p>

      {error && (
        <p className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">{error}</p>
      )}

      <div className={`mt-3 grid gap-5 sm:grid-cols-2 ${loading ? 'opacity-60' : ''}`}>
        {[viewMonth, addMonths(viewMonth, 1)].map((month) => (
          <div key={month}>
            <p className="mb-2 text-center text-sm font-semibold text-[#123D35]">{monthLabel(month)}</p>
            <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-[#26332F]/50">
              {WEEKDAYS.map((w) => (
                <span key={w}>{w}</span>
              ))}
            </div>
            <div className="mt-1 grid grid-cols-7 gap-1">
              {monthCells(month).map((day, idx) =>
                day ? (
                  <button
                    key={day}
                    type="button"
                    disabled={day < today}
                    onClick={() => handlePick(day)}
                    title={booked.has(day) ? 'Booked' : held.has(day) ? 'Another guest is paying for this night' : formatUtcDate(day)}
                    className={`h-9 rounded-md text-xs transition ${dayClass(day)}`}
                  >
                    {Number(day.slice(8, 10))}
                  </button>
                ) : (
                  <span key={`blank-${month}-${idx}`} />
                )
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-[11px] text-[#26332F]/75">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded border border-[#E8E2D6] bg-white" /> Free
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded bg-rose-100" /> Booked
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded bg-amber-100" /> Another guest is paying
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded bg-[#123D35]" /> Your stay
        </span>
      </div>

      {hint && (
        <p className="mt-2 rounded-lg bg-[#F7F4ED] px-3 py-2 text-xs font-medium text-[#123D35]">{hint}</p>
      )}
    </div>
  );
}
