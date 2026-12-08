import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, MapPin } from 'lucide-react';
import useFetch from '../../hooks/useFetch';
import { getFacilityById } from '../../api/publicApi';
import { CATEGORY_LABELS, DAY_NAMES, formatHours } from '../../utils/facility';
import { Loader, ErrorMessage } from '../../components/public/StatusViews';

export default function FacilityDetailPage() {
    const { id } = useParams();
    const { data: facility, loading, error } = useFetch(() => getFacilityById(id), [id]);
    const [activeIndex, setActiveIndex] = useState(0);

    if (loading) return <Loader fullPage />;
    if (error) {
        return (
            <div>
                <ErrorMessage message={error} />
                <p className="pb-12 text-center">
                    <Link to="/facilities" className="text-sm font-medium text-hotel-emerald underline">
                        Back to facilities
                    </Link>
                </p>
            </div>
        );
    }

    // Use the gallery images; fall back to the single image column.
    const photos = facility.images.length
        ? facility.images
        : facility.imageUrl
            ? [{ id: 'main', imageUrl: facility.imageUrl, altText: facility.name }]
            : [];
    const activePhoto = photos[Math.min(activeIndex, photos.length - 1)];

    const hoursByDay = new Map(facility.hours.map((entry) => [entry.dayOfWeek, entry]));

    return (
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
            <Link
                to="/facilities"
                className="inline-flex items-center gap-1 text-sm font-medium text-hotel-emerald hover:text-hotel-gold-dark"
            >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" /> All facilities
            </Link>

            <div className="mt-6 grid gap-10 lg:grid-cols-2">
                <div>
                    {activePhoto ? (
                        <img
                            src={activePhoto.imageUrl}
                            alt={activePhoto.altText || facility.name}
                            className="h-80 w-full rounded-lg object-cover shadow-md sm:h-96"
                        />
                    ) : (
                        <div className="flex h-80 items-center justify-center rounded-lg bg-hotel-emerald font-display text-2xl text-hotel-gold">
                            {facility.name}
                        </div>
                    )}

                    {photos.length > 1 && (
                        <div className="mt-3 flex gap-2 overflow-x-auto">
                            {photos.map((photo, i) => (
                                <button
                                    key={photo.id}
                                    type="button"
                                    onClick={() => setActiveIndex(i)}
                                    aria-label={`Show photo ${i + 1}`}
                                    className={`h-16 w-24 shrink-0 overflow-hidden rounded-md border-2 ${i === activeIndex ? 'border-hotel-gold' : 'border-transparent'
                                        }`}
                                >
                                    <img src={photo.imageUrl} alt="" loading="lazy" className="h-full w-full object-cover" />
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                <div>
                    <span className="text-xs font-semibold uppercase tracking-widest text-hotel-gold-dark">
                        {CATEGORY_LABELS[facility.category] || 'Facility'}
                    </span>
                    <h1 className="mt-1 font-display text-3xl font-semibold text-hotel-emerald">{facility.name}</h1>
                    <p className="mt-4 whitespace-pre-line leading-relaxed text-hotel-charcoal/80">
                        {facility.description}
                    </p>
                    {facility.location && (
                        <p className="mt-4 flex items-center gap-2 text-sm">
                            <MapPin className="h-4 w-4 text-hotel-gold" aria-hidden="true" />
                            {facility.location}
                        </p>
                    )}

                    <h2 className="mt-8 font-display text-xl font-semibold text-hotel-emerald">Opening Hours</h2>
                    {facility.hours.length > 0 ? (
                        <table className="mt-3 w-full max-w-sm text-sm">
                            <tbody>
                                {DAY_NAMES.map((day, index) => {
                                    const entry = hoursByDay.get(index);
                                    return (
                                        <tr key={day} className="border-b border-hotel-beige">
                                            <th scope="row" className="py-2 pr-4 text-left font-medium">
                                                {day}
                                            </th>
                                            <td className="py-2 text-hotel-charcoal/80">{formatHours(entry) || 'Not set'}</td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    ) : (
                        <p className="mt-3 text-sm text-hotel-charcoal/80">
                            {facility.openingHours || 'Opening hours will be announced soon.'}
                        </p>
                    )}
                </div>
            </div>
        </div>
    );
}