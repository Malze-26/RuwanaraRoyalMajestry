export default function PageBanner({ title, subtitle }) {
    return (
        <section className="bg-hotel-emerald py-14 text-center text-white">
            <div className="mx-auto max-w-3xl px-4">
                <h1 className="font-display text-4xl font-semibold">{title}</h1>
                <span className="mx-auto mt-4 block h-0.5 w-16 bg-hotel-gold" aria-hidden="true" />
                {subtitle && <p className="mt-4 text-white/80">{subtitle}</p>}
            </div>
        </section>
    );
}