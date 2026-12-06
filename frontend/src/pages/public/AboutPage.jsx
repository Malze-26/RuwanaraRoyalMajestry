import { Eye, Target } from 'lucide-react';
import useFetch from '../../hooks/useFetch';
import { getAbout } from '../../api/publicApi';
import PageBanner from '../../components/public/PageBanner';
import { Loader, ErrorMessage } from '../../components/public/StatusViews';

export default function AboutPage() {
    const { data: about, loading, error } = useFetch(getAbout, []);

    if (loading) return <Loader fullPage />;
    if (error) return <ErrorMessage message={error} />;

    return (
        <div>
            <PageBanner title={about.title || 'About Us'} />

            <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
                <div className={`grid items-center gap-10 ${about.imageUrl ? 'lg:grid-cols-2' : ''}`}>
                    <div>
                        <h2 className="font-display text-3xl font-semibold text-hotel-emerald">Our Story</h2>
                        <p className="mt-4 whitespace-pre-line leading-relaxed text-hotel-charcoal/80">
                            {about.overview}
                        </p>
                        {about.history && (
                            <p className="mt-4 whitespace-pre-line leading-relaxed text-hotel-charcoal/80">
                                {about.history}
                            </p>
                        )}
                    </div>
                    {about.imageUrl && (
                        <img
                            src={about.imageUrl}
                            alt="The hotel"
                            loading="lazy"
                            className="h-80 w-full rounded-lg object-cover shadow-md"
                        />
                    )}
                </div>
            </section>

            {(about.vision || about.mission) && (
                <section className="bg-white py-16">
                    <div className="mx-auto grid max-w-7xl gap-6 px-4 sm:px-6 md:grid-cols-2">
                        {about.vision && (
                            <div className="rounded-lg border border-hotel-beige bg-hotel-ivory p-8">
                                <Eye className="h-8 w-8 text-hotel-gold" aria-hidden="true" />
                                <h3 className="mt-4 font-display text-2xl font-semibold text-hotel-emerald">Our Vision</h3>
                                <p className="mt-3 whitespace-pre-line text-hotel-charcoal/80">{about.vision}</p>
                            </div>
                        )}
                        {about.mission && (
                            <div className="rounded-lg border border-hotel-beige bg-hotel-ivory p-8">
                                <Target className="h-8 w-8 text-hotel-gold" aria-hidden="true" />
                                <h3 className="mt-4 font-display text-2xl font-semibold text-hotel-emerald">Our Mission</h3>
                                <p className="mt-3 whitespace-pre-line text-hotel-charcoal/80">{about.mission}</p>
                            </div>
                        )}
                    </div>
                </section>
            )}
        </div>
    );
}