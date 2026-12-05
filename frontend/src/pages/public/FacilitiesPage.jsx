import { useEffect, useState } from 'react';
import { getFacilities } from '../../api/facilityApi';
import FacilityCard, { FACILITY_LABELS } from '../../components/public/FacilityCard';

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
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <h1 className="font-serif text-4xl font-bold text-brand-primary">Pool &amp; Hotel Facilities</h1>
        <div className="mt-2 h-0.5 w-16 bg-brand-accent" />

        <div className="mt-6 flex flex-wrap gap-2">
          {['ALL', ...Object.keys(FACILITY_LABELS)].map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setCategory(key)}
              className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
                category === key
                  ? 'bg-brand-primary text-white'
                  : 'border border-brand-line bg-white text-brand-ink hover:border-brand-accent'
              }`}
            >
              {key === 'ALL' ? 'All' : FACILITY_LABELS[key]}
            </button>
          ))}
        </div>

        {loading && <p className="mt-8 text-brand-ink">Loading...</p>}
        {error && <p className="mt-8 text-red-700">{error}</p>}
        {!loading && !error && visible.length === 0 && (
          <p className="mt-8 text-brand-ink/70">No facilities found.</p>
        )}

        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((f) => (
            <FacilityCard key={f.id} facility={f} />
          ))}
        </div>
      </div>
    </div>
  );
}
