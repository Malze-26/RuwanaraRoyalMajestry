import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Clock } from 'lucide-react';
import {
  colomboDateIso,
  formatLkr,
  formatTimeOnly,
  hallApi,
  hallVisitApi,
  packageFitsEventType,
} from '../../api/hallApi';
import TimeSelect from './TimeSelect';
import PromoCodeInput from '../public/PromoCodeInput';

const EVENT_TYPES = ['Wedding', 'Homecoming', 'Corporate Conference', 'Private Event', 'Banquet'];

const TIME_PRESETS = [
  { id: 'DAY', label: 'Day (09:00 - 16:30)', startTime: '09:00', endTime: '16:30' },
  { id: 'NIGHT', label: 'Night (18:00 - 23:30)', startTime: '18:00', endTime: '23:30' },
  { id: 'CUSTOM', label: 'Custom', startTime: '', endTime: '' },
];

/** Staff fill in the event details agreed at the hall visit; the reservation starts as PENDING. */
export default function CreateReservationFromVisitModal({ visit, onClose, onCreated }) {
  const [hall, setHall] = useState(null);
  const [services, setServices] = useState([]);
  const [loadError, setLoadError] = useState('');

  const [eventType, setEventType] = useState('Wedding');
  const [eventDate, setEventDate] = useState('');
  const [slotPreset, setSlotPreset] = useState('DAY');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('16:30');
  const [guestCount, setGuestCount] = useState(100);
  const [packageId, setPackageId] = useState('');
  const [serviceIds, setServiceIds] = useState([]);
  const [specialRequests, setSpecialRequests] = useState(visit.customerNote || '');
  const [promo, setPromo] = useState(null);

  const [availability, setAvailability] = useState(null);
  const [checking, setChecking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    hallApi
      .getHallById(visit.hallId, { includeInactive: true })
      .then((res) => {
        const loaded = res.data?.data?.hall;
        setHall(loaded);
        setServices(res.data?.data?.services || []);
        if (loaded) setGuestCount(Math.min(100, loaded.capacity));
      })
      .catch((err) => setLoadError(err.response?.data?.message || 'Could not load hall details.'));
  }, [visit.hallId]);

  const matchingPackages = useMemo(
    () =>
      (hall?.packages || []).filter((p) => p.isActive !== false && packageFitsEventType(p.name, eventType)),
    [hall, eventType]
  );

  // Changing the event type drops a package that no longer fits.
  useEffect(() => {
    if (packageId && !matchingPackages.some((p) => String(p.id) === String(packageId))) {
      setPackageId('');
    }
  }, [matchingPackages, packageId]);

  const estimate = useMemo(() => {
    if (!hall) return 0;
    const pkg = (hall.packages || []).find((p) => String(p.id) === String(packageId));
    const base = Number(pkg ? pkg.price : hall.basePrice);
    const extras = services.filter((s) => serviceIds.includes(s.id)).reduce((sum, s) => sum + Number(s.price), 0);
    return base + extras;
  }, [hall, packageId, services, serviceIds]);

  const finalEstimate = Math.max(0, estimate - Number(promo?.discountAmount || 0));

  useEffect(() => {
    setPromo(null);
  }, [estimate]);

  function choosePreset(presetId) {
    setSlotPreset(presetId);
    const preset = TIME_PRESETS.find((p) => p.id === presetId);
    if (preset?.startTime) {
      setStartTime(preset.startTime);
      setEndTime(preset.endTime);
    }
    setAvailability(null);
  }

  function toggleService(id) {
    setServiceIds((prev) => (prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]));
  }

  async function checkAvailability() {
    if (!eventDate) {
      setError('Pick the event date first.');
      return;
    }
    setChecking(true);
    setError('');
    try {
      const res = await hallApi.checkAvailability(visit.hallId, { eventDate, startTime, endTime });
      setAvailability(res.data?.data || null);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not check availability.');
    } finally {
      setChecking(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!eventDate) {
      setError('Pick the event date.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const res = await hallVisitApi.createReservationFromVisit(visit.id, {
        eventType,
        eventDate,
        startTime,
        endTime,
        guestCount: Number(guestCount),
        packageId: packageId ? Number(packageId) : null,
        serviceIds,
        specialRequests,
        promoCode: promo?.promoCode || undefined,
      });
      const created = res.data?.data?.reservation;
      await onCreated(
        `Reservation ${created?.reservationReference || ''} created for ${visit.customer?.firstName || 'the customer'}. Send the quotation from the Reservations tab.`
      );
    } catch (err) {
      setError(err.response?.data?.message || 'Could not create the reservation.');
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-4">
      <form onSubmit={handleSubmit} className="my-8 w-full max-w-2xl space-y-4 rounded-lg bg-white p-5 shadow-xl">
        <div>
          <h2 className="text-lg font-bold text-stone-900">Create Reservation</h2>
          <p className="text-xs text-stone-600">
            {visit.customer?.firstName} {visit.customer?.lastName} · {visit.hall?.name} · from visit{' '}
            {visit.visitReference}
          </p>
        </div>

        {loadError && <p className="rounded bg-rose-50 px-3 py-2 text-xs text-rose-700">{loadError}</p>}

        <div>
          <label className="block text-xs font-semibold text-stone-700">Event Type</label>
          <div className="mt-1.5 flex flex-wrap gap-1.5" role="radiogroup" aria-label="Event type">
            {EVENT_TYPES.map((t) => (
              <button
                key={t}
                type="button"
                role="radio"
                aria-checked={eventType === t}
                onClick={() => setEventType(t)}
                className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                  eventType === t
                    ? 'border-royal-700 bg-royal-700 text-white'
                    : 'border-stone-300 bg-white text-stone-700 hover:border-royal-400'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-stone-700">Event Date</label>
            <input
              type="date"
              min={colomboDateIso(0)}
              value={eventDate}
              onChange={(e) => {
                setEventDate(e.target.value);
                setAvailability(null);
              }}
              required
              className="mt-1 w-full rounded border border-stone-300 px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-700">
              Guests (max {hall?.capacity ?? '...'})
            </label>
            <input
              type="number"
              min="1"
              max={hall?.capacity}
              value={guestCount}
              onChange={(e) => setGuestCount(e.target.value)}
              required
              className="mt-1 w-full rounded border border-stone-300 px-3 py-1.5 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-700">Time</label>
          <div className="mt-1 flex flex-wrap gap-3">
            {TIME_PRESETS.map((preset) => (
              <label key={preset.id} className="flex items-center gap-1.5 text-xs text-stone-700">
                <input
                  type="radio"
                  name="createSlotPreset"
                  checked={slotPreset === preset.id}
                  onChange={() => choosePreset(preset.id)}
                />
                {preset.label}
              </label>
            ))}
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <TimeSelect
              label="Start time"
              value={startTime}
              onChange={(value) => {
                setSlotPreset('CUSTOM');
                setStartTime(value);
                setAvailability(null);
              }}
            />
            <TimeSelect
              label="End time"
              value={endTime}
              min={startTime}
              onChange={(value) => {
                setSlotPreset('CUSTOM');
                setEndTime(value);
                setAvailability(null);
              }}
            />
          </div>
          <button
            type="button"
            onClick={checkAvailability}
            disabled={checking}
            className="mt-2 inline-flex items-center gap-1.5 rounded border border-royal-700 bg-royal-50 px-3 py-1.5 text-xs font-semibold text-royal-800 hover:bg-royal-100 disabled:opacity-60"
          >
            <Clock className="h-3.5 w-3.5" /> {checking ? 'Checking...' : 'Check Availability'}
          </button>
          {availability && (
            <div
              className={`mt-2 rounded border p-2 text-xs ${
                availability.available
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-rose-200 bg-rose-50 text-rose-800'
              }`}
            >
              {availability.available ? (
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Free on {availability.eventDate}
                </span>
              ) : (
                <>
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <AlertCircle className="h-3.5 w-3.5" /> Already booked
                  </span>
                  <ul className="mt-1">
                    {availability.conflictingSlots.map((c) => (
                      <li key={c.id}>
                        {formatTimeOnly(c.startTime)} - {formatTimeOnly(c.endTime)}
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          )}
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-700">Package</label>
          <select
            value={packageId}
            onChange={(e) => setPackageId(e.target.value)}
            className="mt-1 w-full rounded border border-stone-300 px-3 py-1.5 text-sm"
          >
            <option value="">Venue only ({hall ? formatLkr(hall.basePrice) : '...'})</option>
            {matchingPackages.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({formatLkr(p.price)})
              </option>
            ))}
          </select>
          <p className="mt-1 text-[11px] text-stone-500">Showing packages that suit a {eventType} event.</p>
        </div>

        {services.length > 0 && (
          <div>
            <label className="block text-xs font-semibold text-stone-700">Add-On Services</label>
            <div className="mt-1 grid gap-1.5 sm:grid-cols-2">
              {services.map((svc) => (
                <label key={svc.id} className="flex items-center gap-2 text-xs text-stone-700">
                  <input type="checkbox" checked={serviceIds.includes(svc.id)} onChange={() => toggleService(svc.id)} />
                  <span>
                    {svc.name} <span className="whitespace-nowrap font-semibold">+ {formatLkr(svc.price)}</span>
                  </span>
                </label>
              ))}
            </div>
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-stone-700">Event Notes</label>
          <textarea
            rows={2}
            value={specialRequests}
            onChange={(e) => setSpecialRequests(e.target.value)}
            placeholder="Stage, catering, decoration notes from the visit..."
            className="mt-1 w-full rounded border border-stone-300 px-3 py-1.5 text-sm"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-stone-700">Promo Code (Optional)</label>
          <PromoCodeInput key={estimate} service="HALLS" amount={estimate} onChange={setPromo} />
        </div>

        <div className="rounded bg-stone-900 px-4 py-3 text-white">
          {promo && (
            <div className="mb-1 flex items-baseline justify-between text-xs text-emerald-300">
              <span>Promo ({promo.promoCode})</span>
              <span>- {formatLkr(promo.discountAmount)}</span>
            </div>
          )}
          <div className="flex items-baseline justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-royal-100">Estimated Total</span>
            <span className="text-lg font-bold">{formatLkr(finalEstimate)}</span>
          </div>
        </div>

        {error && <p className="rounded bg-rose-50 px-3 py-2 text-xs text-rose-700">{error}</p>}

        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded border border-stone-300 px-4 py-2 text-xs font-semibold">
            Close
          </button>
          <button
            type="submit"
            disabled={saving || !hall}
            className="rounded bg-royal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-royal-800 disabled:opacity-60"
          >
            {saving ? 'Creating...' : 'Create Reservation'}
          </button>
        </div>
      </form>
    </div>
  );
}
