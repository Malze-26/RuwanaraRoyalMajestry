import { Link } from 'react-router-dom';
import { Clock } from 'lucide-react';
import { CATEGORY_LABELS, getPrimaryImage, getTodayHours } from '../../utils/facility';

export default function FacilityPreviewCard({ facility }) {
    const image = getPrimaryImage(facility);
    const hours = getTodayHours(facility);

    return (
        <Link
            to={`/facilities/${facility.id}`}
            className="group flex h-full flex-col overflow-hidden rounded-2xl border border-hotel-beige bg-white shadow-xs transition duration-300 hover:-translate-y-1 hover:border-hotel-gold hover:shadow-soft"
        >
            <div className="h-44 overflow-hidden bg-hotel-beige">
                {image ? (
                    <img
                        src={image}
                        alt={facility.name}
                        loading="lazy"
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                ) : (
                    <div className="flex h-full items-center justify-center bg-hotel-emerald text-hotel-gold">
                        <span className="font-display text-lg">{facility.name}</span>
                    </div>
                )}
            </div>

            <div className="flex flex-1 flex-col p-5">
                <span className="text-xs font-semibold uppercase tracking-widest text-hotel-gold-dark">
                    {CATEGORY_LABELS[facility.category] || 'Facility'}
                </span>
                <h3 className="mt-1 font-display text-xl font-semibold text-hotel-emerald">{facility.name}</h3>
                <p className="mt-2 line-clamp-3 flex-1 text-sm text-hotel-charcoal/75">{facility.description}</p>
                {hours && (
                    <p className="mt-4 flex items-center gap-1.5 text-xs text-hotel-charcoal/70">
                        <Clock className="h-3.5 w-3.5 text-hotel-gold" aria-hidden="true" />
                        {hours}
                    </p>
                )}
            </div>
        </Link>
    );
}