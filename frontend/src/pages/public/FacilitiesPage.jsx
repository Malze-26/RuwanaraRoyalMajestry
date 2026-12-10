import { useEffect, useState } from 'react';
import { getFacilities } from '../../api/facilityApi';
import FacilityCard, { FACILITY_LABELS } from '../../components/public/FacilityCard';
import PageBanner from '../../components/public/PageBanner';
import { Loader, ErrorMessage, EmptyState } from '../../components/public/StatusViews';

export default function FacilitiesPage() {
  const [facilities, setFacilities] = useState([]);
  const [category, setCategory] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getFacilities()
      .then(setFacilities)
      .catch(() => setError('Could not load facilities. Please try again later.'))
      .finally(() => setLoading(false));
  }, []);

  const visible = category === 'ALL' ? facilities : facilities.filter((f) => f.category === category);

  return (
    <div className="min-h-[70vh] bg-brand-ivory">
      <PageBanner
        eyebrow="Relax & Unwind"
        title="Pool & Hotel Facilities"
        subtitle="Outdoor pools, garden terraces and everyday comforts for a restful stay."
        image="/images/hotel/pool-deck-balconies.jpg"
      />

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="flex flex-wrap justify-center gap-2">
          {['ALL', ...Object.keys(FACILITY_LABELS)].map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setCategory(key)}
              className={category === key ? 'chip-active' : 'chip-idle'}
            >
              {key === 'ALL' ? 'All' : FACILITY_LABELS[key]}
            </button>
          ))}
        </div>

        {loading && <Loader />}
        {error && <ErrorMessage message={error} />}
        {!loading && !error && visible.length === 0 && <EmptyState message="No facilities found in this category." />}

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((f) => (
            <FacilityCard key={f.id} facility={f} />
          ))}
        </div>
      </div>
    </div>
  );
}
