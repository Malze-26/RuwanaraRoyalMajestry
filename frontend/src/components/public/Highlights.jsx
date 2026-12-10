import {
    BedDouble,
    CalendarDays,
    Utensils,
    Waves,
    Car,
    Wifi,
    Dumbbell,
    Star,
    Sparkles,
} from 'lucide-react';
import SectionTitle from './SectionTitle';
import SmartLink from './SmartLink';

// The `icon` column in HomeHighlights holds one of these keys.
const ICONS = {
    bed: BedDouble,
    calendar: CalendarDays,
    utensils: Utensils,
    pool: Waves,
    waves: Waves,
    car: Car,
    wifi: Wifi,
    gym: Dumbbell,
    star: Star,
};

export default function Highlights({ items }) {
    if (!items || items.length === 0) return null;

    return (
        <section className="bg-white py-16">
            <div className="mx-auto max-w-7xl px-4 sm:px-6">
                <SectionTitle eyebrow="Highlights" title="Why Stay With Us" />
                <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {items.map((item) => {
                        const Icon = ICONS[String(item.icon || '').toLowerCase()] || Sparkles;
                        const card = (
                            <div className="h-full rounded-2xl border border-hotel-beige bg-hotel-ivory p-6 transition duration-300 hover:-translate-y-1 hover:border-hotel-gold hover:shadow-soft">
                                {item.imageUrl ? (
                                    <img
                                        src={item.imageUrl}
                                        alt=""
                                        loading="lazy"
                                        className="mb-4 h-40 w-full rounded-xl object-cover"
                                    />
                                ) : (
                                    <span className="mb-4 inline-flex rounded-full bg-hotel-emerald p-3 text-hotel-gold">
                                        <Icon className="h-6 w-6" aria-hidden="true" />
                                    </span>
                                )}
                                <h3 className="font-display text-xl font-semibold text-hotel-emerald">{item.title}</h3>
                                <p className="mt-2 text-sm text-hotel-charcoal/75">{item.description}</p>
                            </div>
                        );

                        return item.linkUrl ? (
                            <SmartLink key={item.id} to={item.linkUrl} className="block">
                                {card}
                            </SmartLink>
                        ) : (
                            <div key={item.id}>{card}</div>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}