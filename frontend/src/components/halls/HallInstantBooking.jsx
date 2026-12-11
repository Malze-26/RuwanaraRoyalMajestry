import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { CalendarCheck, CheckCircle2, CreditCard, Timer, UserRound } from 'lucide-react';
import { colomboDateIso, formatLkr, hallApi, packageFitsEventType } from '../../api/hallApi';
import { MIN_DEPOSIT_PERCENT, PAYMENT_HOLD_MINUTES, minimumDeposit } from '../../api/bookingApi';
import PromoCodeInput from '../public/PromoCodeInput';
import OnlinePaymentModal from '../payments/OnlinePaymentModal';
import HallSlotCalendar from './HallSlotCalendar';
import { useAuth } from '../../hooks/useAuth';
import useCountdown, { formatCountdown } from '../../hooks/useCountdown';

const EVENT_TYPES = ['Wedding', 'Homecoming', 'Corporate Conference', 'Private Event', 'Banquet'];

// The halls list passes the hall type it was filtered by; map it to an event type.
const PLANNER_EVENT_TYPES = {
  WEDDING: 'Wedding',
  CONFERENCE: 'Corporate Conference',
  BANQUET: 'Banquet',
  MULTI_PURPOSE: 'Private Event',
};

function formatDay(iso) {
  if (!iso) return '';
  return new Date(`${iso}T00:00:00.000Z`).toLocaleDateString('en-GB', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function slotText(slot) {
  return slot ? `${slot.label} (${slot.startTime}–${slot.endTime})` : '';
}

/** Book a hall online: pick a free date and session, choose a package, pay the deposit, done. */
export default function HallInstantBooking({ hall, services }) {
  const { isAuthenticated, user } = useAuth();
  const location = useLocation();
  const plannerState = location.state || {};
  const todayIso = colomboDateIso(0);
  const isCustomer = isAuthenticated && user?.role?.name === 'CUSTOMER';
  const customerName = [user?.customer?.firstName, user?.customer?.lastName].filter(Boolean).join(' ');

  const [eventDate, setEventDate] = useState('');
  const [slot, setSlot] = useState(null);
  const [eventType, setEventType] = useState(PLANNER_EVENT_TYPES[plannerState.eventType] || 'Wedding');
  const [guestCount, setGuestCount] = useState(
    String(Math.min(Number(plannerState.guests) || 100, hall.capacity))
  );
  const [packageId, setPackageId] = useState('');
  const [serviceIds, setServiceIds] = useState([]);
  const [promo, setPromo] = useState(null);
  const [specialRequests, setSpecialRequests] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [reservation, setReservation] = useState(null);
  const [payTarget, setPayTarget] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  // Links like /halls/4#book jump straight to this card.
  useEffect(() => {
    if (location.hash === '#book') {
      document.getElementById('book')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [location.hash]);

  // Bring the result card into view when a reservation is made or its status changes.
  useEffect(() => {
    if (reservation) document.getElementById('book')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [reservation?.id, reservation?.status]);

  const packages = useMemo(
    () => (hall.packages || []).filter((pkg) => packageFitsEventType(pkg.name, eventType)),
    [hall.packages, eventType]
  );

  useEffect(() => {
    if (packageId && !packages.some((pkg) => String(pkg.id) === String(packageId))) {
      setPackageId('');
    }
  }, [packages, packageId]);

  const pricing = useMemo(() => {
    const pkg = packages.find((p) => String(p.id) === String(packageId));
    const base = Number(pkg ? pkg.price : hall.basePrice);
    const servicesTotal = services
      .filter((s) => serviceIds.includes(s.id))
      .reduce((sum, s) => sum + Number(s.price || 0), 0);
    const subtotal = base + servicesTotal;
    const discount = promo ? Number(promo.discountAmount || 0) : 0;
    return { pkg, base, servicesTotal, subtotal, discount, total: Math.max(0, subtotal - discount) };
  }, [packages, packageId, hall.basePrice, services, serviceIds, promo]);

  // A promo code is checked against the subtotal, so clear it when the subtotal changes.
  useEffect(() => {
    setPromo(null);
  }, [pricing.subtotal]);

  function toggleService(id) {
    setServiceIds((current) => (current.includes(id) ? current.filter((x) => x !== id) : [...current, id]));
  }

  function openPayment(res) {
    setPayTarget({
      reservationType: 'HALL',
      id: res.id,
      reference: res.reservationReference,
      title: hall.name,
      total: res.totalPrice,
      paid: res.paidAmount || 0,
      balance: res.remainingBalance ?? res.totalPrice,
      status: res.status,
    });
  }

  async function refreshReservation(reservationId) {
    try {
      const res = await hallApi.getMyReservations();
      const fresh = (res.data?.data?.reservations || []).find((r) => r.id === reservationId);
      if (fresh) setReservation(fresh);
    } catch {
      // Keep what is on screen; My Hall Reservations shows the latest status.
    }
    setRefreshKey((k) => k + 1);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!eventDate || !slot) {
      setError('Please pick a free Day or Night session on the calendar.');
      return;
    }
    const guests = Number(guestCount);
    if (!Number.isInteger(guests) || guests < 1) {
      setError('Please enter the number of guests.');
      return;
    }
    if (guests > hall.capacity) {
      setError(`${hall.name} fits up to ${hall.capacity} guests.`);
      return;
    }

    setSubmitting(true);
    try {
      const res = await hallApi.createReservation({
        hallId: hall.id,
        eventType,
        eventDate,
        startTime: slot.startTime,
        endTime: slot.endTime,
        guestCount: guests,
        packageId: packageId ? Number(packageId) : undefined,
        serviceIds,
        specialRequests: specialRequests.trim() || undefined,
        ...(promo?.promoCode ? { promoCode: promo.promoCode } : {}),
      });
      const created = res.data?.data?.reservation;
      setReservation(created);
      setRefreshKey((k) => k + 1);
      if (created?.status === 'PENDING') openPayment(created);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not reserve the hall. Please try again.');
      if (err.response?.status === 409) {
        setSlot(null);
        setRefreshKey((k) => k + 1);
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div id="book" className="scroll-mt-24 rounded-lg border border-stone-200 bg-white p-6 shadow-sm">
      <p className="text-[11px] font-bold uppercase tracking-wider text-royal-700">Book online · Instant confirmation</p>
      <h2 className="mt-0.5 flex items-center gap-2 font-display text-2xl font-semibold text-hotel-emerald">
        <CalendarCheck className="h-5 w-5 text-royal-700" /> Check Dates &amp; Book {hall.name}
      </h2>
      <p className="mt-1 text-xs text-stone-600">
        Free sessions are open to book. Pay a {MIN_DEPOSIT_PERCENT}% deposit online and your date is
        confirmed straight away, with no waiting for staff approval.
      </p>

      {reservation ? (
        <ReservationResult
          reservation={reservation}
          hallName={hall.name}
          onPay={() => openPayment(reservation)}
          onBookAnother={() => {
            setReservation(null);
            setSlot(null);
            setEventDate('');
            setRefreshKey((k) => k + 1);
          }}
        />
      ) : (
        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-5">
          <HallSlotCalendar
            hallId={hall.id}
            todayIso={todayIso}
            selectedDate={eventDate}
            selectedSlotId={slot?.id}
            refreshKey={refreshKey}
            onSelect={(date, slotDef) => {
              setEventDate(date);
              setSlot(slotDef);
              setError('');
            }}
          />

          <div
            className={`rounded-md border px-3 py-2 text-sm ${
              slot ? 'border-royal-200 bg-royal-50 text-royal-900' : 'border-stone-200 bg-stone-50 text-stone-600'
            }`}
          >
            {slot ? (
              <>
                Selected: <strong>{formatDay(eventDate)}</strong> · {slotText(slot)}
              </>
            ) : (
              'Pick a free Day or Night session on the calendar.'
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-xs font-semibold text-stone-700">
              Event type
              <select
                value={eventType}
                onChange={(e) => setEventType(e.target.value)}
                className="mt-1 w-full rounded border border-stone-300 px-3 py-2 text-sm"
              >
                {EVENT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-xs font-semibold text-stone-700">
              Number of guests (max {hall.capacity})
              <input
                type="number"
                min="1"
                max={hall.capacity}
                value={guestCount}
                onChange={(e) => setGuestCount(e.target.value)}
                className="mt-1 w-full rounded border border-stone-300 px-3 py-2 text-sm"
              />
            </label>
          </div>

          <label className="block text-xs font-semibold text-stone-700">
            Package
            <select
              value={packageId}
              onChange={(e) => setPackageId(e.target.value)}
              className="mt-1 w-full rounded border border-stone-300 px-3 py-2 text-sm"
            >
              <option value="">Venue only ({formatLkr(hall.basePrice)})</option>
              {packages.map((pkg) => (
                <option key={pkg.id} value={pkg.id}>
                  {pkg.name} ({formatLkr(pkg.price)})
                </option>
              ))}
            </select>
            <span className="mt-1 block text-[11px] font-normal text-stone-500">
              Package details and photos are listed further down this page.
            </span>
          </label>

          {services.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-stone-700">Add-on services (optional)</p>
              <div className="mt-1.5 grid gap-2 sm:grid-cols-2">
                {services.map((svc) => (
                  <label
                    key={svc.id}
                    className={`flex cursor-pointer items-center justify-between gap-2 rounded border px-3 py-2 text-xs ${
                      serviceIds.includes(svc.id) ? 'border-royal-700 bg-royal-50' : 'border-stone-200'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={serviceIds.includes(svc.id)}
                        onChange={() => toggleService(svc.id)}
                      />
                      {svc.name}
                    </span>
                    <span className="whitespace-nowrap font-semibold text-royal-800">+ {formatLkr(svc.price)}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          <div>
            <p className="mb-1.5 text-xs font-semibold text-stone-700">Promo code (optional)</p>
            <PromoCodeInput key={pricing.subtotal} service="HALLS" amount={pricing.subtotal} onChange={setPromo} />
          </div>

          <label className="block text-xs font-semibold text-stone-700">
            Special requests (optional)
            <textarea
              rows={2}
              maxLength={2000}
              value={specialRequests}
              onChange={(e) => setSpecialRequests(e.target.value)}
              placeholder="Decorations, menu notes, setup times..."
              className="mt-1 w-full rounded border border-stone-300 px-3 py-2 text-sm"
            />
          </label>

          <div className="rounded-lg bg-hotel-emerald p-4 text-sm text-white">
            <div className="flex justify-between text-white/80">
              <span>{pricing.pkg ? pricing.pkg.name : 'Venue only'}</span>
              <span>{formatLkr(pricing.base)}</span>
            </div>
            {pricing.servicesTotal > 0 && (
              <div className="mt-1 flex justify-between text-white/80">
                <span>Add-on services</span>
                <span>{formatLkr(pricing.servicesTotal)}</span>
              </div>
            )}
            {promo && (
              <div className="mt-1 flex justify-between text-emerald-300">
                <span>Promo ({promo.promoCode})</span>
                <span>-{formatLkr(pricing.discount)}</span>
              </div>
            )}
            <div className="mt-2 flex items-baseline justify-between border-t border-white/15 pt-2">
              <span className="font-semibold">Total</span>
              <span className="text-xl font-bold text-royal-400">{formatLkr(pricing.total)}</span>
            </div>
            <p className="mt-1 text-right text-xs text-white/75">
              Deposit to confirm ({MIN_DEPOSIT_PERCENT}%): <strong>{formatLkr(minimumDeposit(pricing.total))}</strong>
            </p>
          </div>

          {error && <div className="rounded-md bg-rose-50 px-3 py-2 text-xs text-rose-700">{error}</div>}

          {!isAuthenticated ? (
            <Link
              to="/login"
              state={{ from: `/halls/${hall.id}#book` }}
              className="block rounded-md bg-royal-700 px-3 py-2.5 text-center text-sm font-semibold text-white hover:bg-royal-800"
            >
              Log in to book this hall
            </Link>
          ) : !isCustomer ? (
            <div className="rounded-md border border-stone-200 bg-stone-100 p-3 text-xs text-stone-700">
              Signed in as {user?.role?.name}. Halls are booked from a customer account.
            </div>
          ) : (
            <>
              {customerName && (
                <p className="flex items-center gap-1.5 text-xs text-stone-600">
                  <UserRound className="h-3.5 w-3.5 text-royal-700" /> Booking as{' '}
                  <strong className="text-stone-900">{customerName}</strong>
                </p>
              )}
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-royal-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-royal-800 disabled:opacity-60"
              >
                <CreditCard className="h-4 w-4" />
                {submitting ? 'Reserving the hall...' : 'Reserve & Pay Deposit'}
              </button>
              <p className="text-center text-[11px] text-stone-500">
                We hold the session for you for {PAYMENT_HOLD_MINUTES} minutes while you pay.
              </p>
            </>
          )}
        </form>
      )}

      {payTarget && (
        <OnlinePaymentModal
          reservation={payTarget}
          onClose={() => {
            const reservationId = payTarget.id;
            setPayTarget(null);
            refreshReservation(reservationId);
          }}
          onCompleted={() => refreshReservation(payTarget.id)}
        />
      )}
    </div>
  );
}

function ReservationResult({ reservation, hallName, onPay, onBookAnother }) {
  const msLeft = useCountdown(reservation.status === 'PENDING' ? reservation.holdExpiresAt : null);
  const confirmed = reservation.status === 'CONFIRMED';
  const holdLive = reservation.status === 'PENDING' && msLeft > 0;
  const eventDay = String(reservation.eventDate).slice(0, 10);
  const start = String(reservation.startTime).slice(11, 16);
  const end = String(reservation.endTime).slice(11, 16);

  return (
    <div
      className={`mt-5 rounded-lg border p-5 ${
        confirmed ? 'border-emerald-200 bg-emerald-50/60' : 'border-amber-200 bg-amber-50/60'
      }`}
    >
      <div className="flex items-center gap-2">
        {confirmed ? (
          <CheckCircle2 className="h-6 w-6 text-emerald-700" />
        ) : (
          <Timer className="h-6 w-6 text-amber-700" />
        )}
        <h3 className="text-lg font-bold text-stone-900">
          {confirmed ? 'Your hall booking is confirmed!' : 'Complete your deposit payment'}
        </h3>
      </div>

      {!confirmed && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-sm text-amber-900">
          {holdLive ? (
            <span>
              {hallName} is held for you for <strong className="font-mono">{formatCountdown(msLeft)}</strong>.
              Pay the deposit to confirm it.
            </span>
          ) : (
            <span>
              The {PAYMENT_HOLD_MINUTES}-minute hold has ended. You can still pay: if the session is still
              free, your booking is confirmed straight away.
            </span>
          )}
          <button
            type="button"
            onClick={onPay}
            className="inline-flex items-center gap-2 rounded-md bg-royal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-royal-800"
          >
            <CreditCard className="h-4 w-4" /> Pay Deposit
          </button>
        </div>
      )}

      <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-xs text-stone-500">Reference</dt>
          <dd className="font-mono font-bold text-hotel-emerald">{reservation.reservationReference}</dd>
        </div>
        <div>
          <dt className="text-xs text-stone-500">Status</dt>
          <dd className="font-semibold">{confirmed ? 'CONFIRMED' : 'AWAITING DEPOSIT'}</dd>
        </div>
        <div>
          <dt className="text-xs text-stone-500">Event</dt>
          <dd className="font-semibold">
            {reservation.eventType} · {reservation.guestCount} guests
          </dd>
        </div>
        <div>
          <dt className="text-xs text-stone-500">Date &amp; time</dt>
          <dd className="font-semibold">
            {formatDay(eventDay)} · {start}–{end}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-stone-500">Total</dt>
          <dd className="font-semibold">{formatLkr(reservation.totalPrice)}</dd>
        </div>
        <div>
          <dt className="text-xs text-stone-500">Paid / Balance</dt>
          <dd className="font-semibold">
            {formatLkr(reservation.paidAmount || 0)} / {formatLkr(reservation.remainingBalance ?? reservation.totalPrice)}
          </dd>
        </div>
      </dl>

      <div className="mt-5 flex flex-wrap gap-3">
        <Link
          to="/customer/hall-reservations"
          className="rounded-md bg-hotel-emerald px-4 py-2 text-sm font-semibold text-white hover:opacity-90"
        >
          My Hall Reservations
        </Link>
        <button
          type="button"
          onClick={onBookAnother}
          className="rounded-md border border-stone-300 bg-white px-4 py-2 text-sm font-semibold text-stone-700 hover:bg-stone-50"
        >
          Book Another Date
        </button>
      </div>
    </div>
  );
}
