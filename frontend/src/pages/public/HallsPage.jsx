import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Building2, Camera, Check, Sparkles, Users } from 'lucide-react';
import {
  formatHallType,
  formatLkr,
  getHallImageUrl,
  HALL_GALLERY_PHOTOS,
  hallApi,
} from '../../api/hallApi';

const HALL_TYPES = ['ALL', 'WEDDING', 'CONFERENCE', 'BANQUET', 'MULTI_PURPOSE'];

export default function HallsPage() {
  const location = useLocation();
  const plannerState = location.state || {};
  const initialType = HALL_TYPES.includes(plannerState.eventType) ? plannerState.eventType : 'ALL';
  const initialCapacity =
    plannerState.guests && Number(plannerState.guests) > 0 ? String(plannerState.guests) : '';

  const [halls, setHalls] = useState([]);
  const [services, setServices] = useState([]);
  const [typeFilter, setTypeFilter] = useState(initialType);
  const [minCapacity, setMinCapacity] = useState(initialCapacity);
  const [preferredEventDate] = useState(plannerState.eventDate || '');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [availableTypes, setAvailableTypes] = useState([]);

  // Only offer type filters that have at least one active hall, so a filter never shows an empty list.
  useEffect(() => {
    let active = true;
    hallApi
      .getHalls({})
      .then((res) => {
        if (!active) return;
        const allHalls = res.data?.data?.halls || [];
        setAvailableTypes([...new Set(allHalls.map((hall) => hall.type))]);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // The API also returns MULTI_PURPOSE halls for every type filter, so one of those keeps every button useful.
  const hasMultiPurpose = availableTypes.includes('MULTI_PURPOSE');
  const visibleTypes = HALL_TYPES.filter(
    (type) => type === 'ALL' || hasMultiPurpose || availableTypes.includes(type),
  );

  useEffect(() => {
    let active = true;

    async function loadHalls() {
      setLoading(true);
      setError('');
      try {
        const params = {};
        if (typeFilter !== 'ALL') params.type = typeFilter;
        if (minCapacity) params.minCapacity = minCapacity;

        const res = await hallApi.getHalls(params);
        if (active && res.data?.data) {
          setHalls(res.data.data.halls || []);
          setServices(res.data.data.services || []);
        }
      } catch (err) {
        if (active) {
          setError(err.response?.data?.message || 'Unable to load banquet and conference halls.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadHalls();
    return () => {
      active = false;
    };
  }, [typeFilter, minCapacity]);

  return (
    <div className="bg-stone-50">
      <section className="relative overflow-hidden bg-stone-900 py-16 text-white">
        <img
          src="/images/hotel/exterior-facade-signage.jpg"
          alt="Ruwanara Royal Majestry Venue"
          className="absolute inset-0 h-full w-full object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-stone-950/90 via-stone-900/80 to-stone-900/65" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#C5A46D]">
            Weddings, Banquets &amp; Corporate Conferences
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
            Event Halls &amp; Banquet Venues
          </h1>
          <p className="mt-3 max-w-2xl text-sm text-stone-200">
            Browse our air-conditioned reception halls, explore all-inclusive wedding and
            conference packages, and book a time to visit and see the hall. After your visit, our events
            team plans your reservation with you.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="flex flex-col justify-between gap-4 rounded-lg border border-stone-200 bg-white p-4 sm:flex-row sm:items-center">
          <div className="flex flex-wrap gap-2">
            {visibleTypes.map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setTypeFilter(type)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                  typeFilter === type
                    ? 'bg-royal-700 text-white'
                    : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                }`}
              >
                {formatHallType(type)}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="minCapacity" className="text-xs font-medium text-stone-600">
              Minimum Guests:
            </label>
            <input
              id="minCapacity"
              type="number"
              min="1"
              placeholder="e.g. 200"
              value={minCapacity}
              onChange={(e) => setMinCapacity(e.target.value)}
              className="w-28 rounded-md border border-stone-300 px-3 py-1.5 text-sm focus:border-royal-600 focus:outline-none"
            />
          </div>
        </div>

        {error && (
          <div className="mt-6 rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-80 animate-pulse rounded-lg border border-stone-200 bg-white p-5"
              />
            ))}
          </div>
        ) : halls.length === 0 ? (
          <div className="mt-8 rounded-lg border border-stone-200 bg-white p-10 text-center">
            <Building2 className="mx-auto h-10 w-10 text-stone-400" />
            <h2 className="mt-3 text-lg font-semibold text-stone-900">No Matching Halls Found</h2>
            <p className="mt-1 text-sm text-stone-600">
              Adjust your event type or guest capacity filters to view available venues.
            </p>
          </div>
        ) : (
          <div
            className={`mt-8 grid gap-6 ${
              halls.length <= 2 ? 'md:grid-cols-2' : 'md:grid-cols-2 lg:grid-cols-3'
            }`}
          >
            {halls.map((hall) => (
              <article
                key={hall.id}
                className="flex flex-col overflow-hidden rounded-lg border border-stone-200 bg-white shadow-sm transition hover:border-royal-600"
              >
                <div className="relative h-60 bg-stone-200">
                  <img
                    src={getHallImageUrl(hall)}
                    alt={hall.name}
                    onError={(e) => {
                      e.currentTarget.src = '/assets/halls/kings-court.jpg';
                    }}
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute left-3 top-3 rounded bg-stone-900/85 px-2.5 py-1 text-xs font-semibold text-royal-100">
                    {formatHallType(hall.type)}
                  </span>
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-lg font-bold text-stone-900">{hall.name}</h2>
                    <span className="inline-flex shrink-0 items-center gap-1 rounded bg-royal-50 px-2 py-0.5 text-xs font-semibold text-royal-800">
                      <Users className="h-3.5 w-3.5" />
                      Up to {hall.capacity}
                    </span>
                  </div>

                  <p className="mt-2 line-clamp-3 text-sm text-stone-600">{hall.description}</p>

                  {hall.amenities?.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {hall.amenities.slice(0, 4).map((amenity) => (
                        <span
                          key={amenity}
                          className="inline-flex items-center gap-1 rounded border border-stone-200 bg-stone-50 px-2 py-0.5 text-xs text-stone-700"
                        >
                          <Check className="h-3 w-3 text-royal-700" />
                          {amenity}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="mt-auto border-t border-stone-100 pt-4">
                    <div className="flex items-baseline justify-between">
                      <div>
                        <span className="text-xs text-stone-500">Base Venue Rate</span>
                        <p className="text-base font-bold text-stone-900">
                          {formatLkr(hall.basePrice)}
                        </p>
                      </div>
                      <span className="text-xs font-medium text-stone-600">
                        {hall.packages?.length || 0} Packages
                      </span>
                    </div>

                    <Link
                      to={`/halls/${hall.id}`}
                      state={
                        preferredEventDate || minCapacity || typeFilter !== 'ALL'
                          ? {
                              preferredEventDate,
                              eventType: typeFilter !== 'ALL' ? typeFilter : plannerState.eventType,
                              guests: minCapacity ? Number(minCapacity) : plannerState.guests,
                            }
                          : undefined
                      }
                      className="mt-4 block w-full rounded-md bg-royal-700 px-4 py-2 text-center text-sm font-semibold text-white transition hover:bg-royal-800"
                    >
                      View Packages &amp; Details
                    </Link>
                    <Link
                      to={`/halls/${hall.id}#visit`}
                      state={
                        preferredEventDate || minCapacity || typeFilter !== 'ALL'
                          ? {
                              preferredEventDate,
                              eventType: typeFilter !== 'ALL' ? typeFilter : plannerState.eventType,
                              guests: minCapacity ? Number(minCapacity) : plannerState.guests,
                            }
                          : undefined
                      }
                      className="mt-2 block w-full rounded-md border border-royal-700 px-4 py-2 text-center text-sm font-semibold text-royal-700 transition hover:bg-royal-50"
                    >
                      Book a Visit to See This Hall
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        {/* Authentic Venue Photo Gallery */}
        <div className="mt-12 rounded-lg border border-stone-200 bg-white p-6">
          <div className="flex items-center gap-2">
            <Camera className="h-5 w-5 text-royal-700" />
            <h2 className="text-lg font-bold text-stone-900">Venue Photo Gallery</h2>
          </div>
          <p className="mt-1 text-sm text-stone-600">
            Real event moments, chandelier halls, cultural welcomes, and banquet table setups at
            Ruwanara Royal Majestry, Narammala.
          </p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {HALL_GALLERY_PHOTOS.map((photo) => (
              <figure
                key={photo.url}
                className="group overflow-hidden rounded-lg border border-stone-200 bg-stone-900"
              >
                <div className="relative h-48 overflow-hidden">
                  <img
                    src={photo.url}
                    alt={photo.label}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-stone-950/90 via-stone-950/55 to-transparent p-3 text-white">
                    <figcaption className="text-sm font-semibold">{photo.label}</figcaption>
                    <p className="mt-0.5 text-xs text-stone-200">{photo.caption}</p>
                  </div>
                </div>
              </figure>
            ))}
          </div>
        </div>

        {services.length > 0 && (
          <div className="mt-12 rounded-lg border border-stone-200 bg-white p-6">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-royal-700" />
              <h2 className="text-lg font-bold text-stone-900">Optional Event Add-On Services</h2>
            </div>
            <p className="mt-1 text-sm text-stone-600">
              Enhance any wedding, homecoming, or corporate event with add-on services available
              during reservation.
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {services.map((svc) => (
                <div
                  key={svc.id}
                  className="flex items-start justify-between rounded-md border border-stone-200 bg-stone-50 p-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-stone-900">{svc.name}</p>
                    {svc.description && (
                      <p className="mt-0.5 text-xs text-stone-600">{svc.description}</p>
                    )}
                  </div>
                  <span className="ml-3 shrink-0 text-xs font-bold text-royal-800">
                    {formatLkr(svc.price)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
