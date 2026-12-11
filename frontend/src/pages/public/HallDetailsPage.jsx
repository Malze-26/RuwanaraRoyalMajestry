import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CalendarCheck, ClipboardList, Sparkles, Users, Wallet } from 'lucide-react';
import {
  formatHallType,
  formatLkr,
  getHallGalleryPhotos,
  getHallImageUrl,
  hallApi,
  isSamePhoto,
} from '../../api/hallApi';
import HallVisitBooking from '../../components/halls/HallVisitBooking';
import GuestReviewsSection from '../../components/public/GuestReviewsSection';

// After the visit, staff create the reservation with the customer, so the page only explains the next steps.
const NEXT_STEPS = [
  {
    icon: CalendarCheck,
    title: 'Visit the hall',
    text: 'Come at your booked time. Our events team shows you the hall and talks through menus and decorations.',
  },
  {
    icon: ClipboardList,
    title: 'Reserve the hall at the hotel',
    text: 'Halls are not booked online. During your visit our team reserves the hall with you: date, time, guests, package and add-ons.',
  },
  {
    icon: Wallet,
    title: 'Quotation and deposit',
    text: 'You get the quotation in My Hall Reservations. The booking is confirmed once the deposit is paid.',
  },
];

export default function HallDetailsPage() {
  const { id } = useParams();

  const [hall, setHall] = useState(null);
  const [services, setServices] = useState([]);
  const [activeImageUrl, setActiveImageUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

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

  const galleryImages = useMemo(() => {
    if (!hall) return [];
    const primaryUrl = getHallImageUrl(hall);
    return [
      { url: primaryUrl, label: hall.name },
      ...getHallGalleryPhotos(hall).filter((item) => !isSamePhoto(item.url, primaryUrl)),
    ];
  }, [hall]);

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
          <div className="min-w-0 space-y-6 lg:col-span-2">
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
                    <h1 className="mt-2 font-display text-3xl font-semibold text-hotel-emerald sm:text-4xl">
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

            {/* Event packages (information only; chosen with staff after the visit) */}
            <div className="rounded-lg border border-stone-200 bg-white p-6">
              <h2 className="font-display text-xl font-semibold text-hotel-emerald">Event Packages</h2>
              <p className="mt-1 text-xs text-stone-600">
                You can pick a package, or the hall only, with our events team after your visit.
              </p>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="rounded-lg border border-stone-200 p-4">
                  <span className="block font-semibold text-stone-900">Venue Only (Base Rate)</span>
                  <span className="mt-0.5 block whitespace-nowrap text-sm font-bold text-royal-800">
                    {formatLkr(hall.basePrice)}
                  </span>
                  <p className="mt-1 text-xs text-stone-600">
                    Standard hall reservation without preset catering package.
                  </p>
                </div>

                {(hall.packages || []).map((pkg) => (
                  <div key={pkg.id} className="overflow-hidden rounded-lg border border-stone-200">
                    {pkg.images?.length > 0 && (
                      <div className={`grid gap-0.5 ${pkg.images.length > 1 ? 'grid-cols-3' : 'grid-cols-1'}`}>
                        <img
                          src={pkg.images[0]}
                          alt={`${pkg.name} photo`}
                          loading="lazy"
                          className={`h-36 w-full object-cover ${pkg.images.length > 1 ? 'col-span-2' : ''}`}
                        />
                        {pkg.images.length > 1 && (
                          <div className="grid grid-rows-2 gap-0.5">
                            {pkg.images.slice(1, 3).map((url) => (
                              <img key={url} src={url} alt="" loading="lazy" className="h-full min-h-0 w-full object-cover" />
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                    <div className="p-4">
                    <span className="block font-semibold text-stone-900">{pkg.name}</span>
                    <span className="mt-0.5 block whitespace-nowrap text-sm font-bold text-royal-800">
                      {formatLkr(pkg.price)}
                    </span>
                    <p className="mt-1 text-xs text-stone-600">{pkg.description}</p>
                    {pkg.inclusions?.length > 0 && (
                      <ul className="mt-2 space-y-0.5 text-xs text-stone-700">
                        {pkg.inclusions.map((inc) => (
                          <li key={inc}>• {inc}</li>
                        ))}
                      </ul>
                    )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Optional add-on services (information only) */}
            {services.length > 0 && (
              <div className="rounded-lg border border-stone-200 bg-white p-6">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-royal-700" />
                  <h2 className="font-display text-xl font-semibold text-hotel-emerald">Add-On Event Services</h2>
                </div>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {services.map((svc) => (
                    <div key={svc.id} className="rounded-lg border border-stone-200 p-3">
                      <p className="text-sm font-semibold text-stone-900">{svc.name}</p>
                      <p className="whitespace-nowrap text-xs font-bold text-royal-800">
                        + {formatLkr(svc.price)}
                      </p>
                      {svc.description && (
                        <p className="mt-0.5 text-xs text-stone-600">{svc.description}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
            {/* Guest Reviews for this Hall */}
            <GuestReviewsSection hallId={hall.id} subjectLabel={hall.name} />
          </div>

          {/* Right Column: visit booking and what happens next */}
          <div className="min-w-0 space-y-6">
            <HallVisitBooking hall={hall} />

            <div className="rounded-lg border border-stone-200 bg-white p-6 shadow-sm">
              <h2 className="font-display text-xl font-semibold text-hotel-emerald">What Happens Next</h2>
              <ol className="mt-4 space-y-4">
                {NEXT_STEPS.map((step, index) => {
                  const Icon = step.icon;
                  return (
                    <li key={step.title} className="flex gap-3">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-royal-50 text-royal-800">
                        <Icon className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-royal-700">
                          Step {index + 2}
                        </p>
                        <p className="text-sm font-semibold text-stone-900">{step.title}</p>
                        <p className="mt-0.5 text-xs text-stone-600">{step.text}</p>
                      </div>
                    </li>
                  );
                })}
              </ol>
              <p className="mt-4 inline-flex items-center gap-1.5 text-xs text-stone-500">
                <Users className="h-3.5 w-3.5" /> Up to {hall.capacity} guests in this hall.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
