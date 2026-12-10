import { useEffect, useState } from 'react';
import { Utensils, Wine, Coffee, Clock, MapPin } from 'lucide-react';
import { getRestaurants, getMenuByRestaurant } from '../../api/restaurantApi';
import MenuItemCard from '../../components/public/MenuItemCard';
import PageBanner from '../../components/public/PageBanner';
import { Loader, ErrorMessage, EmptyState } from '../../components/public/StatusViews';

const DINING_BANNER = {
  eyebrow: 'The Royal Pavilion & Poolside Bar',
  title: 'Restaurant & Bar',
  subtitle: 'Sri Lankan rice & curry, Indian classics, Asian favourites and fresh seafood, served indoors or on the terrace.',
  image: '/images/hotel/banquet-table-setting.jpg',
};

const TYPE_ICONS = { RESTAURANT: Utensils, BAR: Wine, CAFE: Coffee, LOUNGE: Wine };

function VenueBanner({ restaurant }) {
  const [imgFailed, setImgFailed] = useState(false);
  const Icon = TYPE_ICONS[restaurant.type] || Utensils;

  if (restaurant.imageUrl && !imgFailed) {
    return (
      <img
        src={restaurant.imageUrl}
        alt={restaurant.name}
        onError={() => setImgFailed(true)}
        className="mb-4 h-56 w-full rounded-lg object-cover"
      />
    );
  }

  return (
    <div className="relative mb-4 flex h-40 items-center justify-center overflow-hidden rounded-lg bg-gradient-to-br from-brand-primary via-[#1B5247] to-[#0E2F29]">
      <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-brand-accent/10" />
      <div className="absolute -bottom-12 left-10 h-32 w-32 rounded-full bg-brand-accent/10" />
      <div className="relative flex h-20 w-20 items-center justify-center rounded-full border border-brand-accent/60 bg-white/5">
        <Icon className="h-9 w-9 text-brand-accent" strokeWidth={1.5} />
      </div>
    </div>
  );
}

export default function DiningPage() {
  const [restaurants, setRestaurants] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [menu, setMenu] = useState(null);
  const [loading, setLoading] = useState(true);
  const [menuLoading, setMenuLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    getRestaurants()
      .then((data) => {
        setRestaurants(data);
        if (data.length > 0) setSelectedId(data[0].id);
      })
      .catch(() => setError('Could not load restaurants. Please try again later.'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    setMenuLoading(true);
    getMenuByRestaurant(selectedId)
      .then(setMenu)
      .catch(() => setError('Could not load the menu.'))
      .finally(() => setMenuLoading(false));
  }, [selectedId]);

  if (loading) return <Loader fullPage />;
  if (error || restaurants.length === 0) {
    return (
      <div className="min-h-[70vh] bg-brand-ivory">
        <PageBanner {...DINING_BANNER} />
        {error ? <ErrorMessage message={error} /> : <EmptyState message="No dining venues available right now." />}
      </div>
    );
  }

  const restaurant = menu?.restaurant;

  return (
    <div className="min-h-[70vh] bg-brand-ivory">
      <PageBanner {...DINING_BANNER} />

      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
        <div className="flex flex-wrap justify-center gap-2">
          {restaurants.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setSelectedId(r.id)}
              className={`${selectedId === r.id ? 'chip-active' : 'chip-idle'} py-2`}
            >
              {r.name}
            </button>
          ))}
        </div>

        {menuLoading && <Loader />}

        {!menuLoading && restaurant && (
          <>
            <section className="card mt-10 p-6 sm:p-8">
              <VenueBanner key={restaurant.id} restaurant={restaurant} />
              <h2 className="font-serif text-2xl font-semibold text-brand-primary sm:text-3xl">{restaurant.name}</h2>
              <p className="mt-2 leading-relaxed text-brand-ink/75">{restaurant.description}</p>
              <div className="mt-4 flex flex-wrap gap-2 text-sm text-brand-ink">
                {restaurant.openingHours && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-line bg-brand-ivory px-3 py-1">
                    <Clock className="h-4 w-4 text-brand-accent" aria-hidden="true" />
                    {restaurant.openingHours}
                  </span>
                )}
                {restaurant.location && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-line bg-brand-ivory px-3 py-1">
                    <MapPin className="h-4 w-4 text-brand-accent" aria-hidden="true" />
                    {restaurant.location}
                  </span>
                )}
              </div>
            </section>

            <section className="mt-10 space-y-10">
              {menu.categories.length === 0 && <EmptyState message="Menu coming soon." />}
              {menu.categories.map((cat) => (
                <div key={cat.id}>
                  <div className="flex items-center gap-4">
                    <h3 className="shrink-0 font-serif text-2xl font-semibold text-brand-primary">{cat.name}</h3>
                    <span className="h-px flex-1 bg-gradient-to-r from-brand-accent/70 to-transparent" aria-hidden="true" />
                  </div>
                  {cat.description && <p className="mt-1 text-sm text-brand-ink/70">{cat.description}</p>}
                  <div className="mt-4 grid gap-3 md:grid-cols-2">
                    {cat.items.map((item) => (
                      <MenuItemCard key={item.id} item={item} />
                    ))}
                  </div>
                </div>
              ))}
            </section>
          </>
        )}
      </div>
    </div>
  );
}
