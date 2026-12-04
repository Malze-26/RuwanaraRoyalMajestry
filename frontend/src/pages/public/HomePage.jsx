import { Link } from 'react-router-dom';

export default function HomePage() {
  return (
    <div>
      <section className="bg-stone-900 py-20 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <p className="text-sm font-semibold uppercase tracking-widest text-royal-100">
            Welcome to Ruwanara Royal Majesty
          </p>
          <h1 className="mt-3 max-w-2xl text-4xl font-bold tracking-tight sm:text-5xl">
            Luxury Stays, Grand Weddings &amp; Seamless Hospitality
          </h1>
          <p className="mt-4 max-w-2xl text-base text-stone-300">
            Explore our rooms, wedding and conference halls, fine dining venues, swimming pool, and
            exclusive seasonal offers.
          </p>
          <div className="mt-8 flex flex-wrap gap-4">
            <Link
              to="/rooms"
              className="rounded-md bg-royal-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-royal-700"
            >
              Explore Rooms
            </Link>
            <Link
              to="/halls"
              className="rounded-md border border-stone-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-stone-800"
            >
              Reserve a Hall
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <h2 className="text-xl font-semibold text-stone-900">Quick Module Navigation</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { title: 'Rooms & Suites', desc: 'Browse categories & availability', to: '/rooms' },
            { title: 'Wedding & Conference Halls', desc: 'View halls, packages & services', to: '/halls' },
            { title: 'Restaurant & Bar', desc: 'Explore menus & dining hours', to: '/dining' },
            { title: 'Offers & Promotions', desc: 'Seasonal hotel & event deals', to: '/offers' },
          ].map((card) => (
            <Link
              key={card.to}
              to={card.to}
              className="rounded-lg border border-stone-200 bg-white p-5 transition hover:border-royal-600 hover:shadow-sm"
            >
              <h3 className="font-semibold text-stone-900">{card.title}</h3>
              <p className="mt-1 text-sm text-stone-600">{card.desc}</p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
