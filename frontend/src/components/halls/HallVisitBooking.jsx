import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { CalendarClock, CheckCircle2, Eye, UserRound } from 'lucide-react';
import { colomboDateIso, hallVisitApi } from '../../api/hallApi';
import { useAuth } from '../../hooks/useAuth';

/** Step 1 on a hall page: book a free time to come and see the hall. It is confirmed straight away; the hall itself is reserved at the hotel. */
export default function HallVisitBooking({ hall }) {
  const { isAuthenticated, user } = useAuth();
  const location = useLocation();
  const minDate = colomboDateIso(1);
  const maxDate = colomboDateIso(90);

  const plannerState = location.state || {};
  const initialNote = (() => {
    const parts = [];
    if (plannerState.eventType) parts.push(`Event: ${plannerState.eventType.replaceAll('_', ' ')}`);
    if (plannerState.guests) parts.push(`Approx. ${plannerState.guests} guests`);
    if (plannerState.preferredEventDate) parts.push(`Preferred event date: ${plannerState.preferredEventDate}`);
    return parts.join(' | ');
  })();

  const [visitDate, setVisitDate] = useState('');
  const [slots, setSlots] = useState([]);
  const [startTime, setStartTime] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [customerNote, setCustomerNote] = useState(initialNote);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [created, setCreated] = useState(null);

  const accountPhone = user?.customer?.phone || '';
  const customerName = [user?.customer?.firstName, user?.customer?.lastName].filter(Boolean).join(' ');

  // Start with the phone number saved on the customer's account; they can still change it.
  useEffect(() => {
    if (accountPhone) setContactPhone((current) => current || accountPhone);
  }, [accountPhone]);

  // Links like /halls/4#visit jump straight to this card.
  useEffect(() => {
    if (location.hash === '#visit' && hall?.id) {
      document.getElementById('visit')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [location.hash, hall?.id]);

  useEffect(() => {
    if (!visitDate || !hall?.id) {
      setSlots([]);
      return;
    }
    let cancelled = false;
    setLoadingSlots(true);
    setError('');
    setStartTime('');
    hallVisitApi
      .getSlots(hall.id, visitDate)
      .then((res) => !cancelled && setSlots(res.data?.data?.slots || []))
      .catch((err) => !cancelled && setError(err.response?.data?.message || 'Could not load visit times.'))
      .finally(() => !cancelled && setLoadingSlots(false));
    return () => {
      cancelled = true;
    };
  }, [visitDate, hall?.id]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!visitDate || !startTime) {
      setError('Please pick a date and a time to visit.');
      return;
    }
    const phoneDigits = contactPhone.replace(/[\s-]/g, '');
    if (!phoneDigits) {
      setError('Please enter a contact phone number so our team can call you.');
      return;
    }
    if (!/^(?:0|\+94)\d{9}$/.test(phoneDigits)) {
      setError('Please enter a valid phone number, for example 077 123 4567.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await hallVisitApi.createVisit({
        hallId: hall.id,
        visitDate,
        startTime,
        contactPhone: contactPhone.trim(),
        customerNote: customerNote || undefined,
      });
      setCreated(res.data?.data?.visit);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not book the visit. Please try again.');
      if (err.response?.status === 409) {
        hallVisitApi.getSlots(hall.id, visitDate).then((r) => setSlots(r.data?.data?.slots || []));
        setStartTime('');
      }
    } finally {
      setSubmitting(false);
    }
  }

  const isCustomer = isAuthenticated && user?.role?.name === 'CUSTOMER';

  return (
    <div id="visit" className="scroll-mt-24 rounded-lg border border-royal-200 bg-royal-50/40 p-6 shadow-sm">
      <p className="text-[11px] font-bold uppercase tracking-wider text-royal-700">Step 1 · Book a visit</p>
      <h2 className="mt-0.5 flex items-center gap-2 text-lg font-bold text-stone-900">
        <Eye className="h-5 w-5 text-royal-700" /> Visit &amp; See the Hall
      </h2>
      <p className="mt-1 text-xs text-stone-600">
        Pick a free time to come in, walk through {hall?.name}, and talk about menus and decorations
        with our events team. Your visit is confirmed straight away. The hall itself is reserved with
        our team at the hotel during your visit.
      </p>

      {created ? (
        <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
          <div className="flex items-center gap-2 font-semibold">
            <CheckCircle2 className="h-5 w-5 text-emerald-700" /> Visit confirmed
          </div>
          <p className="mt-1 text-xs">
            Reference <strong>{created.visitReference}</strong> for{' '}
            {String(created.visitDate).slice(0, 10)} at {String(created.startTime).slice(11, 16)} is
            confirmed. Please come to the front desk at that time. If you can't make it, cancel it in My
            Hall Visits.
          </p>
          <Link
            to="/customer/hall-reservations"
            className="mt-3 inline-block text-xs font-semibold text-emerald-800 underline"
          >
            View my visits
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-3">
          {isCustomer && customerName && (
            <div className="flex items-center gap-2 rounded-md border border-royal-100 bg-white px-3 py-2 text-xs text-stone-700">
              <UserRound className="h-4 w-4 text-royal-700" />
              <span>
                Booking as <strong className="text-stone-900">{customerName}</strong>
              </span>
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold text-stone-700">Visit date</label>
            <input
              type="date"
              min={minDate}
              max={maxDate}
              value={visitDate}
              onChange={(e) => setVisitDate(e.target.value)}
              className="mt-1 w-full rounded border border-stone-300 px-3 py-1.5 text-sm"
            />
          </div>

          {visitDate && (
            <div>
              <label className="block text-xs font-semibold text-stone-700">
                Time (1 hour, 9:00 am to 5:00 pm)
              </label>
              {loadingSlots ? (
                <p className="mt-1 text-xs text-stone-500">Checking free times...</p>
              ) : (
                <>
                  <div className="mt-1.5 grid grid-cols-4 gap-1.5">
                    {slots.map((slot) => (
                      <button
                        key={slot.startTime}
                        type="button"
                        disabled={!slot.available}
                        aria-label={`${slot.startTime} ${slot.available ? 'free' : 'booked'}`}
                        title={slot.reason || `${slot.startTime} - ${slot.endTime}`}
                        onClick={() => setStartTime(slot.startTime)}
                        className={`flex flex-col items-center rounded border px-1 py-1 text-xs font-semibold leading-tight transition ${
                          startTime === slot.startTime
                            ? 'border-royal-700 bg-royal-700 text-white'
                            : slot.available
                            ? 'border-emerald-300 bg-white text-stone-800 hover:border-royal-400'
                            : 'cursor-not-allowed border-rose-200 bg-rose-50 text-rose-400'
                        }`}
                      >
                        <span className={slot.available ? '' : 'line-through'}>{slot.startTime}</span>
                        <span className="text-[9px] font-bold uppercase tracking-wide">
                          {startTime === slot.startTime ? 'Selected' : slot.available ? 'Free' : 'Booked'}
                        </span>
                      </button>
                    ))}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-stone-600">
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2.5 w-2.5 rounded-sm border border-emerald-300 bg-white" /> Free
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2.5 w-2.5 rounded-sm bg-royal-700" /> Your pick
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2.5 w-2.5 rounded-sm border border-rose-200 bg-rose-50" /> Already booked
                    </span>
                  </div>
                </>
              )}
              {!loadingSlots && slots.length > 0 && slots.every((s) => !s.available) && (
                <p className="mt-1 text-xs text-amber-700">No free times on this day. Please try another date.</p>
              )}
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
            <div>
              <label className="block text-xs font-semibold text-stone-700">Contact phone</label>
              <input
                type="tel"
                required
                value={contactPhone}
                maxLength={30}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder="07X XXX XXXX"
                className="mt-1 w-full rounded border border-stone-300 px-3 py-1.5 text-sm"
              />
              <p className="mt-1 text-[11px] text-stone-500">
                Our events team will call this number if anything changes.
              </p>
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700">Note (optional)</label>
              <textarea
                rows={2}
                maxLength={1000}
                value={customerNote}
                onChange={(e) => setCustomerNote(e.target.value)}
                placeholder="Event type, rough guest count, date you have in mind..."
                className="mt-1 w-full rounded border border-stone-300 px-3 py-1.5 text-sm"
              />
            </div>
          </div>

          {error && <div className="rounded-md bg-rose-50 px-3 py-2 text-xs text-rose-700">{error}</div>}

          {!isAuthenticated ? (
            <Link
              to="/login"
              state={{ from: hall?.id ? `/halls/${hall.id}#visit` : '/halls' }}
              className="block rounded-md bg-royal-700 px-3 py-2 text-center text-sm font-semibold text-white hover:bg-royal-800"
            >
              Log in to book a visit
            </Link>
          ) : !isCustomer ? (
            <div className="rounded-md border border-stone-200 bg-stone-100 p-3 text-xs text-stone-700">
              Signed in as {user?.role?.name}. Visits are booked from a customer account.
            </div>
          ) : (
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-royal-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-royal-800 disabled:opacity-60"
            >
              <CalendarClock className="h-4 w-4" />
              {submitting ? 'Booking...' : 'Book My Visit'}
            </button>
          )}
        </form>
      )}
    </div>
  );
}
