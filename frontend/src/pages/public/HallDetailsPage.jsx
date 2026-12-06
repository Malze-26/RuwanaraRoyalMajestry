import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  formatHallType,
  formatLkr,
  formatTimeOnly,
  getHallGalleryPhotos,
  getHallImageUrl,
  hallApi,
  isSamePhoto,
} from '../../api/hallApi';
import { useAuth } from '../../hooks/useAuth';
import HallVisitBooking from '../../components/halls/HallVisitBooking';

const EVENT_TYPES = ['Wedding', 'Homecoming', 'Corporate Conference', 'Private Event', 'Banquet'];

const TIME_PRESETS = [
  { id: 'DAY', label: 'Day Function (09:00 - 16:30)', startTime: '09:00', endTime: '16:30' },
  { id: 'NIGHT', label: 'Night Function (18:00 - 23:30)', startTime: '18:00', endTime: '23:30' },
  { id: 'CUSTOM', label: 'Custom Time Window', startTime: '', endTime: '' },
];

export default function HallDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();

  const [hall, setHall] = useState(null);
  const [services, setServices] = useState([]);
  const [activeImageUrl, setActiveImageUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [eventType, setEventType] = useState('Wedding');
  const [eventDate, setEventDate] = useState('');
  const [slotPreset, setSlotPreset] = useState('DAY');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('16:30');
  const [guestCount, setGuestCount] = useState(150);
  const [selectedPackageId, setSelectedPackageId] = useState('');
  const [selectedServiceIds, setSelectedServiceIds] = useState([]);
  const [specialRequests, setSpecialRequests] = useState('');

  const [checkingAvail, setCheckingAvail] = useState(false);
  const [availabilityResult, setAvailabilityResult] = useState(null);
  const [availError, setAvailError] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [createdReservation, setCreatedReservation] = useState(null);

  useEffect(() => {
    let active = true;
    async function loadHall() {
      setLoading(true);
      setLoadError('');
      try {
        const res = await hallApi.getHallById(id);
        if (active && res.data?.data) {
          const loadedHall = res.data.data.hall;
          setHall(loadedHall);
          setServices(res.data.data.services || []);
          setActiveImageUrl(getHallImageUrl(loadedHall));
          setGuestCount(Math.min(150, loadedHall.capacity));
        }
      } catch (err) {
        if (active) {
          setLoadError(err.response?.data?.message || 'Unable to load hall details.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadHall();
    return () => {
      active = false;
    };
  }, [id]);

  const selectedPackage = useMemo(() => {
    if (!hall || !selectedPackageId) return null;
    return hall.packages?.find((p) => String(p.id) === String(selectedPackageId)) || null;
  }, [hall, selectedPackageId]);

  const galleryImages = useMemo(() => {
    if (!hall) return [];
    const primaryUrl = getHallImageUrl(hall);
    const merged = [
      { url: primaryUrl, label: hall.name },
      ...getHallGalleryPhotos(hall).filter((item) => !isSamePhoto(item.url, primaryUrl)),
    ];
    return merged;
  }, [hall]);

  const estimate = useMemo(() => {
    if (!hall) return { baseOrPkg: 0, servicesTotal: 0, total: 0 };
    const baseOrPkg = Number(selectedPackage ? selectedPackage.price : hall.basePrice);
    const servicesTotal = services
      .filter((s) => selectedServiceIds.includes(s.id))
      .reduce((sum, s) => sum + Number(s.price), 0);
    return {
      baseOrPkg,
      servicesTotal,
      total: baseOrPkg + servicesTotal,
    };
  }, [hall, selectedPackage, services, selectedServiceIds]);

  function handlePresetChange(presetId) {
    setSlotPreset(presetId);
    const found = TIME_PRESETS.find((p) => p.id === presetId);
    if (found && found.startTime) {
      setStartTime(found.startTime);
      setEndTime(found.endTime);
    }
    setAvailabilityResult(null);
  }

  function toggleService(serviceId) {
    setSelectedServiceIds((prev) =>
      prev.includes(serviceId) ? prev.filter((sid) => sid !== serviceId) : [...prev, serviceId]
    );
  }

  async function handleCheckAvailability() {
    if (!eventDate || !startTime || !endTime) {
      setAvailError('Please select an event date, start time, and end time first.');
      return;
    }
    setCheckingAvail(true);
    setAvailError('');
    setAvailabilityResult(null);
    try {
      const params = { eventDate, startTime, endTime };
      if (selectedPackageId) params.packageId = selectedPackageId;
      if (selectedServiceIds.length > 0) params.serviceIds = selectedServiceIds.join(',');
      const res = await hallApi.checkAvailability(id, params);
      setAvailabilityResult(res.data?.data || null);
    } catch (err) {
      setAvailError(err.response?.data?.message || 'Failed to check hall availability.');
    } finally {
      setCheckingAvail(false);
    }
  }

  async function handleSubmitReservation(e) {
    e.preventDefault();
    setSubmitError('');
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    if (!eventDate) {
      setSubmitError('Please select a preferred event date.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await hallApi.createReservation({
        hallId: Number(id),
        eventType,
        eventDate,
        startTime,
        endTime,
        guestCount: Number(guestCount),
        packageId: selectedPackageId ? Number(selectedPackageId) : null,
        serviceIds: selectedServiceIds,
        specialRequests,
      });
      setCreatedReservation(res.data?.data?.reservation || null);
    } catch (err) {
      setSubmitError(err.response?.data?.message || 'Unable to submit hall reservation request.');
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="h-96 animate-pulse rounded-lg border border-stone-200 bg-white" />
      </div>
    );
  }

  if (loadError || !hall) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <div className="rounded-lg border border-rose-200 bg-rose-50 p-6 text-rose-800">
          <p className="font-semibold">{loadError || 'Hall not found.'}</p>
          <Link to="/halls" className="mt-3 inline-flex items-center gap-1 text-sm underline">
            <ArrowLeft className="h-4 w-4" /> Back to Halls
          </Link>
        </div>
      </div>
    );
  }

  const todayIso = new Date().toISOString().slice(0, 10);

  return (
    <div className="bg-stone-50 py-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <Link
          to="/halls"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 hover:text-stone-900"
        >
          <ArrowLeft className="h-4 w-4" /> Back to All Halls
        </Link>

        <div className="mt-4 grid gap-8 lg:grid-cols-3">
          {/* Left 2 Columns: Hall Overview, Packages, Services */}
          <div className="space-y-6 lg:col-span-2">
            <div className="overflow-hidden rounded-lg border border-stone-200 bg-white shadow-sm">
              <img
                src={activeImageUrl || getHallImageUrl(hall)}
                alt={hall.name}
                onError={(e) => {
                  e.currentTarget.src = '/assets/halls/kings-court.jpg';
                }}
                className="h-80 w-full object-cover"
              />
              <div className="flex gap-2 overflow-x-auto border-b border-stone-200 bg-stone-100 p-3">
                {galleryImages.map((photo) => {
                  const isCurrent = (activeImageUrl || getHallImageUrl(hall)) === photo.url;
                  return (
                    <button
                      key={photo.url}
                      type="button"
                      onClick={() => setActiveImageUrl(photo.url)}
                      title={photo.label}
                      className={`h-16 w-24 shrink-0 overflow-hidden rounded border-2 transition ${
                        isCurrent ? 'border-royal-700 ring-1 ring-royal-700' : 'border-transparent opacity-75 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={photo.url}
                        alt={photo.label}
                        className="h-full w-full object-cover"
                      />
                    </button>
                  );
                })}
              </div>
              <div className="p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="rounded bg-royal-50 px-2.5 py-1 text-xs font-semibold text-royal-800">
                      {formatHallType(hall.type)}
                    </span>
                    <h1 className="mt-2 text-2xl font-bold text-stone-900 sm:text-3xl">
                      {hall.name}
                    </h1>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-stone-500">Base Venue Price</p>
                    <p className="text-xl font-bold text-royal-800">{formatLkr(hall.basePrice)}</p>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-4 text-sm text-stone-600">
                  <span className="inline-flex items-center gap-1.5">
                    <Users className="h-4 w-4 text-royal-700" /> Maximum Capacity: {hall.capacity}{' '}
                    Guests
                  </span>
                </div>

                <p className="mt-4 text-sm leading-relaxed text-stone-700">{hall.description}</p>

                {hall.amenities?.length > 0 && (
                  <div className="mt-5">
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                      Included Venue Facilities
                    </h2>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {hall.amenities.map((item) => (
                        <span
                          key={item}
                          className="rounded-md border border-stone-200 bg-stone-50 px-3 py-1 text-xs font-medium text-stone-700"
                        >
                          {item}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Packages Selection */}
            <div className="rounded-lg border border-stone-200 bg-white p-6">
              <h2 className="text-lg font-bold text-stone-900">1. Select Event Package (Optional)</h2>
              <p className="mt-1 text-xs text-stone-600">
                Choose a curated event package or book the hall venue only at the base rate.
              </p>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setSelectedPackageId('')}
                  className={`rounded-lg border p-4 text-left transition ${
                    selectedPackageId === ''
                      ? 'border-royal-700 bg-royal-50 ring-1 ring-royal-700'
                      : 'border-stone-200 hover:border-stone-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-stone-900">Venue Only (Base Rate)</span>
                    <span className="text-sm font-bold text-royal-800">
                      {formatLkr(hall.basePrice)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-stone-600">
                    Standard hall reservation without preset catering package.
                  </p>
                </button>

                {(hall.packages || []).map((pkg) => {
                  const active = String(selectedPackageId) === String(pkg.id);
                  return (
                    <button
                      key={pkg.id}
                      type="button"
                      onClick={() => setSelectedPackageId(String(pkg.id))}
                      className={`rounded-lg border p-4 text-left transition ${
                        active
                          ? 'border-royal-700 bg-royal-50 ring-1 ring-royal-700'
                          : 'border-stone-200 hover:border-stone-300'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-stone-900">{pkg.name}</span>
                        <span className="text-sm font-bold text-royal-800">
                          {formatLkr(pkg.price)}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-stone-600">{pkg.description}</p>
                      {pkg.inclusions?.length > 0 && (
                        <ul className="mt-2 space-y-0.5 text-xs text-stone-700">
                          {pkg.inclusions.map((inc) => (
                            <li key={inc}>• {inc}</li>
                          ))}
                        </ul>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Optional Add-on Services */}
            {services.length > 0 && (
              <div className="rounded-lg border border-stone-200 bg-white p-6">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-royal-700" />
                  <h2 className="text-lg font-bold text-stone-900">2. Add-On Event Services</h2>
                </div>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {services.map((svc) => {
                    const checked = selectedServiceIds.includes(svc.id);
                    return (
                      <label
                        key={svc.id}
                        className={`flex cursor-pointer items-start justify-between gap-3 rounded-lg border p-3 transition ${
                          checked ? 'border-royal-700 bg-royal-50' : 'border-stone-200 hover:bg-stone-50'
                        }`}
                      >
                        <div className="flex items-start gap-2.5">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleService(svc.id)}
                            className="mt-1 h-4 w-4 rounded border-stone-300 text-royal-700 focus:ring-royal-600"
                          />
                          <div>
                            <p className="text-sm font-semibold text-stone-900">{svc.name}</p>
                            {svc.description && (
                              <p className="text-xs text-stone-600">{svc.description}</p>
                            )}
                          </div>
                        </div>
                        <span className="shrink-0 text-xs font-bold text-royal-800">
                          +{formatLkr(svc.price)}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Availability Checker + Reservation Form */}
          <div className="space-y-6">
            <HallVisitBooking hall={hall} />

            <div className="rounded-lg border border-stone-200 bg-white p-6 shadow-sm">
              <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500">Step 2</p>
              <h2 className="text-lg font-bold text-stone-900">Request Hall Reservation</h2>
              <p className="mt-1 text-xs text-stone-600">
                All new requests start as <strong>PENDING</strong> until confirmed by hotel staff.
              </p>

              {createdReservation ? (
                <div className="mt-5 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-emerald-900">
                  <div className="flex items-center gap-2 font-semibold">
                    <CheckCircle2 className="h-5 w-5 text-emerald-700" />
                    Reservation Request Submitted!
                  </div>
                  <p className="mt-2 text-xs">
                    Reference: <strong>{createdReservation.reservationReference}</strong>
                  </p>
                  <p className="mt-1 text-xs">
                    Estimated Total: <strong>{formatLkr(createdReservation.totalPrice)}</strong>
                  </p>
                  <div className="mt-4 flex flex-col gap-2">
                    <Link
                      to="/customer/hall-reservations"
                      className="rounded-md bg-emerald-700 px-3 py-2 text-center text-xs font-semibold text-white hover:bg-emerald-800"
                    >
                      View My Hall Reservations
                    </Link>
                    <button
                      type="button"
                      onClick={() => setCreatedReservation(null)}
                      className="text-xs font-medium text-emerald-800 underline"
                    >
                      Submit Another Request
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmitReservation} className="mt-5 space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-stone-700">Event Type</label>
                    <select
                      value={eventType}
                      onChange={(e) => setEventType(e.target.value)}
                      className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2 text-sm focus:border-royal-600 focus:outline-none"
                    >
                      {EVENT_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-700">Event Date</label>
                    <input
                      type="date"
                      min={todayIso}
                      value={eventDate}
                      onChange={(e) => {
                        setEventDate(e.target.value);
                        setAvailabilityResult(null);
                      }}
                      required
                      className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2 text-sm focus:border-royal-600 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-700">
                      Time Slot Preference
                    </label>
                    <div className="mt-1 space-y-1.5">
                      {TIME_PRESETS.map((preset) => (
                        <label key={preset.id} className="flex items-center gap-2 text-xs text-stone-700">
                          <input
                            type="radio"
                            name="slotPreset"
                            checked={slotPreset === preset.id}
                            onChange={() => handlePresetChange(preset.id)}
                          />
                          {preset.label}
                        </label>
                      ))}
                    </div>

                    <div className="mt-2 grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] text-stone-500">Start Time</label>
                        <input
                          type="time"
                          value={startTime}
                          onChange={(e) => {
                            setSlotPreset('CUSTOM');
                            setStartTime(e.target.value);
                            setAvailabilityResult(null);
                          }}
                          required
                          className="mt-0.5 w-full rounded-md border border-stone-300 px-2.5 py-1.5 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-stone-500">End Time</label>
                        <input
                          type="time"
                          value={endTime}
                          onChange={(e) => {
                            setSlotPreset('CUSTOM');
                            setEndTime(e.target.value);
                            setAvailabilityResult(null);
                          }}
                          required
                          className="mt-0.5 w-full rounded-md border border-stone-300 px-2.5 py-1.5 text-sm"
                        />
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleCheckAvailability}
                    disabled={checkingAvail}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-royal-700 bg-royal-50 px-4 py-2 text-xs font-semibold text-royal-800 hover:bg-royal-100 disabled:opacity-60"
                  >
                    <Clock className="h-4 w-4" />
                    {checkingAvail ? 'Checking Calendar...' : 'Check Date & Time Availability'}
                  </button>

                  {availError && (
                    <div className="rounded-md bg-rose-50 px-3 py-2 text-xs text-rose-700">
                      {availError}
                    </div>
                  )}

                  {availabilityResult && (
                    <div
                      className={`rounded-md border p-3 text-xs ${
                        availabilityResult.available
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                          : 'border-rose-200 bg-rose-50 text-rose-800'
                      }`}
                    >
                      {availabilityResult.available ? (
                        <div className="flex items-center gap-2 font-semibold">
                          <CheckCircle2 className="h-4 w-4" />
                          Available on {availabilityResult.eventDate}!
                        </div>
                      ) : (
                        <div>
                          <div className="flex items-center gap-2 font-semibold">
                            <AlertCircle className="h-4 w-4" />
                            Time Slot Conflict Detected
                          </div>
                          <ul className="mt-1 space-y-0.5">
                            {availabilityResult.conflictingSlots.map((c) => (
                              <li key={c.id}>
                                Already booked: {formatTimeOnly(c.startTime)} - {formatTimeOnly(c.endTime)}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-stone-700">
                      Expected Guests (Max {hall.capacity})
                    </label>
                    <input
                      type="number"
                      min="1"
                      max={hall.capacity}
                      value={guestCount}
                      onChange={(e) => setGuestCount(e.target.value)}
                      required
                      className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2 text-sm focus:border-royal-600 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-700">
                      Special Requests / Event Notes
                    </label>
                    <textarea
                      rows="3"
                      value={specialRequests}
                      onChange={(e) => setSpecialRequests(e.target.value)}
                      placeholder="Stage arrangement, catering notes, conference projector needs..."
                      className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2 text-sm focus:border-royal-600 focus:outline-none"
                    />
                  </div>

                  <div className="rounded-md bg-stone-900 p-4 text-white">
                    <p className="text-xs font-semibold uppercase tracking-wider text-royal-100">
                      Estimated Quotation Summary
                    </p>
                    <div className="mt-2 space-y-1 text-xs text-stone-300">
                      <div className="flex justify-between">
                        <span>{selectedPackage ? selectedPackage.name : 'Hall Base Rate'}</span>
                        <span>{formatLkr(estimate.baseOrPkg)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Add-On Services ({selectedServiceIds.length})</span>
                        <span>{formatLkr(estimate.servicesTotal)}</span>
                      </div>
                    </div>
                    <div className="mt-3 flex items-baseline justify-between border-t border-stone-700 pt-2">
                      <span className="text-sm font-semibold">Estimated Total</span>
                      <span className="text-lg font-bold text-royal-100">
                        {formatLkr(estimate.total)}
                      </span>
                    </div>
                  </div>

                  {submitError && (
                    <div className="rounded-md bg-rose-50 px-3 py-2 text-xs text-rose-700">
                      {submitError}
                    </div>
                  )}

                  {!isAuthenticated ? (
                    <div className="space-y-2 rounded-md border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                      <p>Please log in with a customer account to submit a reservation request.</p>
                      <Link
                        to="/login"
                        className="block rounded-md bg-royal-700 px-3 py-2 text-center font-semibold text-white hover:bg-royal-800"
                      >
                        Login to Continue
                      </Link>
                    </div>
                  ) : user?.role?.name !== 'CUSTOMER' ? (
                    <div className="rounded-md border border-stone-200 bg-stone-100 p-3 text-xs text-stone-700">
                      Signed in as {user?.role?.name}. Customer reservation requests require a
                      Customer account.
                    </div>
                  ) : (
                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-royal-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-royal-800 disabled:opacity-60"
                    >
                      <CalendarCheck className="h-4 w-4" />
                      {submitting ? 'Submitting Request...' : 'Submit Reservation Request'}
                    </button>
                  )}
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
