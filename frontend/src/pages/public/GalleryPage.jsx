import { useState } from 'react';
import useFetch from '../../hooks/useFetch';
import { getGallery } from '../../api/publicApi';
import PageBanner from '../../components/public/PageBanner';
import GalleryGrid from '../../components/public/GalleryGrid';
import { Loader, ErrorMessage, EmptyState } from '../../components/public/StatusViews';

const CATEGORIES = [
    { value: '', label: 'All' },
    { value: 'HOTEL', label: 'Hotel' },
    { value: 'ROOMS', label: 'Rooms' },
    { value: 'BANQUET_HALLS', label: 'Banquet Halls' },
    { value: 'RESTAURANT', label: 'Restaurant' },
    { value: 'POOLS', label: 'Pools' },
    { value: 'FACILITIES', label: 'Facilities' },
    { value: 'EVENTS', label: 'Events' },
];

export default function GalleryPage() {
    const [category, setCategory] = useState('');
    const { data: images, loading, error } = useFetch(() => getGallery(category), [category]);

    return (
        <div>
            <PageBanner
                eyebrow="Gallery"
                title="Moments at Ruwanara"
                subtitle="A glimpse of our rooms, halls, pool and celebrations."
                image="/images/hotel/exterior-night-illuminated.jpg"
            />

            <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
                <div className="flex flex-wrap justify-center gap-2" role="tablist" aria-label="Gallery categories">
                    {CATEGORIES.map((item) => (
                        <button
                            key={item.value}
                            type="button"
                            role="tab"
                            aria-selected={category === item.value}
                            onClick={() => setCategory(item.value)}
                            className={category === item.value ? 'chip-active' : 'chip-idle'}
                        >
                            {item.label}
                        </button>
                    ))}
                </div>

                <div className="mt-10">
                    {loading && <Loader />}
                    {!loading && error && <ErrorMessage message={error} />}
                    {!loading && !error && images && images.length === 0 && (
                        <EmptyState message="No photos in this category yet." />
                    )}
                    {!loading && !error && images && images.length > 0 && <GalleryGrid images={images} />}
                </div>
            </section>
        </div>
    );
}