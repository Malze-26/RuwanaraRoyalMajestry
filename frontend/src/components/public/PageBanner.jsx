/**
 * Shared header for public inner pages.
 * Pass `image` for a photo background; without it the banner is solid emerald.
 */
export default function PageBanner({ title, subtitle, eyebrow, image, children }) {
    return (
        <section className="relative isolate overflow-hidden bg-hotel-emerald text-white">
            {image && (
                <img
                    src={image}
                    alt=""
                    aria-hidden="true"
                    className="absolute inset-0 -z-10 h-full w-full object-cover"
                />
            )}
            <div
                className={`absolute inset-0 -z-10 ${image
                    ? 'bg-gradient-to-b from-hotel-emerald-dark/80 via-hotel-emerald/75 to-hotel-emerald-dark/90'
                    : 'bg-gradient-to-br from-hotel-emerald-dark via-hotel-emerald to-royal-600'
                    }`}
                aria-hidden="true"
            />

            <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:py-20">
                {eyebrow && (
                    <p className="text-xs font-semibold uppercase tracking-[0.3em] text-hotel-gold">{eyebrow}</p>
                )}
                <h1 className={`font-display text-4xl font-semibold leading-tight sm:text-5xl ${eyebrow ? 'mt-3' : ''}`}>
                    {title}
                </h1>
                <span className="mx-auto mt-5 block h-0.5 w-16 bg-hotel-gold" aria-hidden="true" />
                {subtitle && <p className="mx-auto mt-5 max-w-2xl text-base text-white/85 sm:text-lg">{subtitle}</p>}
                {children && <div className="mt-8">{children}</div>}
            </div>
        </section>
    );
}
