import { useEffect, useState } from 'react';
import { Utensils, Wine, Coffee } from 'lucide-react';
import { getRestaurants, getMenuByRestaurant } from '../../api/restaurantApi';
import MenuItemCard from '../../components/public/MenuItemCard';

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

  if (loading) return <p className="bg-brand-ivory p-10 text-center text-brand-ink">Loading...</p>;
  if (error) return <p className="bg-brand-ivory p-10 text-center text-red-700">{error}</p>;
  if (restaurants.length === 0) {
    return (
      <p className="bg-brand-ivory p-10 text-center text-brand-ink">
        No dining venues available right now.
      </p>
    );
  }

  const restaurant = menu?.restaurant;

  return (
    <div className="min-h-[70vh] bg-brand-ivory">
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <h1 className="font-serif text-4xl font-bold text-brand-primary">Restaurant &amp; Bar</h1>
        <div className="mt-2 h-0.5 w-16 bg-brand-accent" />

        <div className="mt-6 flex flex-wrap gap-2">
          {restaurants.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setSelectedId(r.id)}
              className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                selectedId === r.id
                  ? 'bg-brand-primary text-white'
                  : 'border border-brand-line bg-white text-brand-ink hover:border-brand-accent'
              }`}
            >
              {r.name}
            </button>
          ))}
        </div>

        {menuLoading && <p className="mt-8 text-brand-ink">Loading menu...</p>}

        {!menuLoading && restaurant && (
          <>
            <section className="mt-8 rounded-xl border border-brand-line bg-white p-6">
              <VenueBanner key={restaurant.id} restaurant={restaurant} />
              <h2 className="font-serif text-2xl font-semibold text-brand-ink">{restaurant.name}</h2>
              <p className="mt-2 text-brand-ink/70">{restaurant.description}</p>
              <p className="mt-3 text-sm text-brand-ink">
                <strong>Opening hours:</strong> {restaurant.openingHours}
              </p>
              {restaurant.location && (
                <p className="text-sm text-brand-ink">
                  <strong>Location:</strong> {restaurant.location}
                </p>
              )}
            </section>

            <section className="mt-8 space-y-8">
              {menu.categories.length === 0 && <p className="text-brand-ink/70">Menu coming soon.</p>}
              {menu.categories.map((cat) => (
                <div key={cat.id}>
                  <h3 className="border-b border-brand-accent pb-1 font-serif text-xl font-semibold text-brand-primary">
                    {cat.name}
                  </h3>
                  {cat.description && <p className="mt-1 text-sm text-brand-ink/70">{cat.description}</p>}
                  <div className="mt-3 grid gap-3 md:grid-cols-2">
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
