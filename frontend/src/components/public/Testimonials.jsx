import { Quote, Star } from 'lucide-react';
import SectionTitle from './SectionTitle';

export default function Testimonials({ items }) {
    if (!items || items.length === 0) return null;

    return (
        <section className="bg-white py-16">
            <div className="mx-auto max-w-7xl px-4 sm:px-6">
                <SectionTitle eyebrow="Guest Reviews" title="What Our Guests Say" />
                <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {items.map((item) => (
                        <figure
                            key={item.id}
                            className="relative flex h-full flex-col rounded-2xl border border-hotel-beige bg-hotel-ivory p-7 transition duration-300 hover:border-hotel-gold hover:shadow-soft"
                        >
                            <Quote className="absolute right-6 top-6 h-8 w-8 text-hotel-gold/25" aria-hidden="true" />
                            <div className="flex gap-1" aria-label={`${item.rating} out of 5 stars`}>
                                {[1, 2, 3, 4, 5].map((n) => (
                                    <Star
                                        key={n}
                                        className={`h-4 w-4 ${n <= item.rating ? 'fill-hotel-gold text-hotel-gold' : 'text-hotel-beige'
                                            }`}
                                    />
                                ))}
                            </div>
                            <blockquote className="mt-4 flex-1 font-display text-base italic leading-relaxed text-hotel-charcoal/85">
                                &ldquo;{item.comment}&rdquo;
                            </blockquote>
                            <figcaption className="mt-5 border-t border-hotel-beige pt-4 text-sm font-semibold text-hotel-emerald">
                                {item.guestName}
                            </figcaption>
                        </figure>
                    ))}
                </div>
            </div>
        </section>
    );
}