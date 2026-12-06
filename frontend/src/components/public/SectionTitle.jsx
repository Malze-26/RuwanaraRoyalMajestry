export default function SectionTitle({ eyebrow, title, subtitle, align = 'center' }) {
    const alignment = align === 'left' ? 'text-left' : 'text-center mx-auto';

    return (
        <div className={`max-w-2xl ${alignment}`}>
            {eyebrow && (
                <p className="text-xs font-semibold uppercase tracking-[0.25em] text-hotel-gold-dark">
                    {eyebrow}
                </p>
            )}
            <h2 className="mt-2 font-display text-3xl font-semibold text-hotel-emerald sm:text-4xl">
                {title}
            </h2>
            <span
                className={`mt-4 block h-0.5 w-16 bg-hotel-gold ${align === 'left' ? '' : 'mx-auto'}`}
                aria-hidden="true"
            />
            {subtitle && <p className="mt-4 text-hotel-charcoal/75">{subtitle}</p>}
        </div>
    );
}