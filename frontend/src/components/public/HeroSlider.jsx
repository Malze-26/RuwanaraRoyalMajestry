import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import SmartLink from './SmartLink';

export default function HeroSlider({ slides, hotelInfo }) {
    const [index, setIndex] = useState(0);
    const count = slides.length;

    useEffect(() => {
        if (count < 2) return undefined;
        const timer = setInterval(() => setIndex((current) => (current + 1) % count), 6000);
        return () => clearInterval(timer);
    }, [count, index]);

    // No slides in the database yet: show a simple branded hero instead.
    if (count === 0) {
        return (
            <section className="bg-hotel-emerald py-24 text-white">
                <div className="mx-auto max-w-7xl px-4 sm:px-6">
                    <p className="text-xs font-semibold uppercase tracking-[0.3em] text-hotel-gold">Welcome</p>
                    <h1 className="mt-3 max-w-2xl font-display text-4xl font-semibold sm:text-5xl">
                        {hotelInfo?.name || 'Ruwanara Royal Majestry'}
                    </h1>
                    {hotelInfo?.tagline && <p className="mt-4 max-w-xl text-white/80">{hotelInfo.tagline}</p>}
                    <div className="mt-8 flex flex-wrap gap-4">
                        <SmartLink
                            to="/rooms"
                            className="rounded-md bg-hotel-gold px-5 py-2.5 text-sm font-semibold text-hotel-emerald transition hover:bg-hotel-gold-dark"
                        >
                            Explore Rooms
                        </SmartLink>
                        <SmartLink
                            to="/halls"
                            className="rounded-md border border-white/60 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10"
                        >
                            Reserve a Hall
                        </SmartLink>
                    </div>
                </div>
            </section>
        );
    }

    const active = slides[index];
    const go = (step) => setIndex((current) => (current + step + count) % count);

    return (
        <section className="relative h-[70vh] min-h-[460px] overflow-hidden bg-hotel-emerald-dark">
            {slides.map((slide, i) => (
                <img
                    key={slide.id}
                    src={slide.imageUrl}
                    alt=""
                    className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${i === index ? 'opacity-100' : 'opacity-0'
                        }`}
                />
            ))}
            <div className="absolute inset-0 bg-gradient-to-r from-hotel-emerald-dark/80 via-hotel-emerald/40 to-transparent" />

            <div className="relative mx-auto flex h-full max-w-7xl items-center px-4 sm:px-6">
                <div className="max-w-2xl text-white">
                    <h1 className="font-display text-4xl font-semibold leading-tight sm:text-5xl">{active.title}</h1>
                    {active.subtitle && <p className="mt-4 text-lg text-white/85">{active.subtitle}</p>}
                    {active.buttonText && active.buttonLink && (
                        <SmartLink
                            to={active.buttonLink}
                            className="mt-8 inline-block rounded-md bg-hotel-gold px-6 py-3 text-sm font-semibold text-hotel-emerald transition hover:bg-hotel-gold-dark"
                        >
                            {active.buttonText}
                        </SmartLink>
                    )}
                </div>
            </div>

            {count > 1 && (
                <>
                    <button
                        type="button"
                        onClick={() => go(-1)}
                        aria-label="Previous slide"
                        className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-black/30 p-2 text-white transition hover:bg-black/50"
                    >
                        <ChevronLeft className="h-6 w-6" />
                    </button>
                    <button
                        type="button"
                        onClick={() => go(1)}
                        aria-label="Next slide"
                        className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-black/30 p-2 text-white transition hover:bg-black/50"
                    >
                        <ChevronRight className="h-6 w-6" />
                    </button>
                    <div className="absolute bottom-5 left-1/2 flex -translate-x-1/2 gap-2">
                        {slides.map((slide, i) => (
                            <button
                                key={slide.id}
                                type="button"
                                onClick={() => setIndex(i)}
                                aria-label={`Go to slide ${i + 1}`}
                                className={`h-2.5 rounded-full transition-all ${i === index ? 'w-7 bg-hotel-gold' : 'w-2.5 bg-white/60'
                                    }`}
                            />
                        ))}
                    </div>
                </>
            )}
        </section>
    );
}