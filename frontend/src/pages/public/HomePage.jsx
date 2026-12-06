import { Link } from 'react-router-dom';

export default function HomePage() {
  return (
    <div className="bg-[#F7F4ED] text-[#26332F]">
      <section className="relative overflow-hidden bg-gradient-to-br from-[#0E2F29] via-[#123D35] to-[#1B5247] py-20 text-[#F7F4ED]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#C5A46D]">
            Welcome to Ruwanara Royal Majesty
          </p>
          <h1 className="mt-3 max-w-2xl text-4xl font-bold tracking-tight text-white sm:text-5xl">
            Luxury Stays, Grand Weddings &amp; Seamless Hospitality
          </h1>
          <p className="mt-4 max-w-2xl text-base text-[#F7F4ED]/80">
            Explore our rooms, wedding and conference halls, fine dining venues, swimming pool, and
            exclusive seasonal offers.
          </p>
          <div className="mt-8 flex flex-wrap gap-4">
            <Link
              to="/rooms"
              className="rounded-xl bg-[#C5A46D] px-5 py-2.5 text-sm font-semibold text-[#123D35] shadow-sm transition hover:bg-[#d4b782]"
            >
              Explore Rooms
            </Link>
            <Link
              to="/halls"
              className="rounded-xl border border-[#C5A46D]/60 px-5 py-2.5 text-sm font-semibold text-[#F7F4ED] transition hover:bg-white/10"
            >
              Reserve a Hall
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#C5A46D]">
          Explore the Estate
        </p>
        <h2 className="mt-1 text-2xl font-bold text-[#123D35]">Quick Module Navigation</h2>
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { title: 'Rooms & Suites', desc: 'Browse categories & availability', to: '/rooms' },
            { title: 'Wedding & Conference Halls', desc: 'View halls, packages & services', to: '/halls' },
            { title: 'Restaurant & Bar', desc: 'Explore menus & dining hours', to: '/dining' },
            { title: 'Offers & Promotions', desc: 'Seasonal hotel & event deals', to: '/offers' },
          ].map((card) => (
            <Link
              key={card.to}
              to={card.to}
              className="rounded-2xl border border-[#E8E2D6] bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-[#C5A46D] hover:shadow-md"
            >
              <h3 className="font-semibold text-[#123D35]">{card.title}</h3>
              <p className="mt-1.5 text-sm text-[#26332F]/75">{card.desc}</p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
