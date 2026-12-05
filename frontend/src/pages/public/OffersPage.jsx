import { useEffect, useState } from 'react';
import { offerApi, apiErrorMessage } from '../../api/offerApi';
import OfferCard from '../../components/public/OfferCard';

const FILTERS = [['', 'All'], ['ROOMS', 'Rooms'], ['HALLS', 'Halls & Events'], ['DINING', 'Dining']];

export default function OffersPage() {
  const [filter, setFilter] = useState('');
  const [offers, setOffers] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setOffers(null);
    offerApi.listLive(filter ? { applicableTo: filter } : {}).then(setOffers).catch((e) => setError(apiErrorMessage(e)));
  }, [filter]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-bold text-stone-900">Offers &amp; Promotions</h1>
      <p className="mt-2 text-stone-600">Seasonal deals for your stay, celebrations and events.</p>

      <div className="mt-6 flex flex-wrap gap-2">
        {FILTERS.map(([v, l]) => (
          <button key={v} type="button" onClick={() => setFilter(v)}
            className={`rounded-full px-4 py-1.5 text-sm font-medium ${filter === v ? 'bg-royal-700 text-white' : 'border border-stone-300 bg-white text-stone-700 hover:bg-stone-100'}`}>
            {l}
          </button>
        ))}
      </div>

      {error && <p className="mt-6 text-sm text-red-700">{error}</p>}
      {offers === null && !error && <p className="mt-6 text-sm text-stone-500">Loading offers...</p>}
      {offers?.length === 0 && <p className="mt-6 text-sm text-stone-500">No active offers right now. Please check back soon.</p>}
      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {offers?.map((o) => <OfferCard key={o.id} offer={o} />)}
      </div>
    </div>
  );
}
