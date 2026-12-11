import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BadgePercent, CalendarCheck, Gift } from 'lucide-react';
import { offerApi, apiErrorMessage } from '../../api/offerApi';
import OfferCard, { CopyCode, EndsBadge } from '../../components/public/OfferCard';
import { TARGET, discountLabel, fmtDate } from '../../utils/offerFormat';
import PageBanner from '../../components/public/PageBanner';
import { Loader, ErrorMessage, EmptyState } from '../../components/public/StatusViews';

const FILTERS = [['', 'All offers'], ['ROOMS', 'Rooms & Stays'], ['HALLS', 'Halls & Events'], ['DINING', 'Dining']];

function Featured({ offer }) {
  const t = TARGET[offer.applicableTo] || TARGET.ALL;
  return (
    <section className="relative overflow-hidden rounded-3xl bg-stone-900 shadow-xl">
      {offer.bannerImageUrl && <img src={offer.bannerImageUrl} alt={offer.title} className="absolute inset-0 h-full w-full object-cover opacity-60" />}
      <div className="absolute inset-0 bg-gradient-to-r from-stone-900 via-stone-900/80 to-transparent" />
      <div className="relative grid gap-6 p-8 md:grid-cols-2 md:p-14">
        <div className="text-white">
          <div className="flex flex-wrap items-center gap-3">
            <span className="rounded-full bg-[#C5A46D] px-3 py-1 text-xs font-bold uppercase tracking-widest text-[#123D35]">Featured offer</span>
            <EndsBadge validTo={offer.validTo} />
          </div>
          <h2 className="mt-5 font-display text-3xl font-semibold leading-tight md:text-5xl">{offer.title}</h2>
          <p className="mt-4 max-w-lg text-base leading-relaxed text-stone-200">{offer.description}</p>
          <p className="mt-5 font-display text-5xl font-bold text-hotel-gold">{discountLabel(offer)}</p>
          <div className="mt-6 flex flex-wrap items-center gap-4">
            <Link to={t.to} className="btn-gold px-6 py-3">{t.cta}</Link>
            {offer.promoCode && <CopyCode code={offer.promoCode} dark />}
          </div>
          <p className="mt-4 text-xs text-stone-300">Valid {fmtDate(offer.validFrom)} – {fmtDate(offer.validTo)}</p>
        </div>
      </div>
    </section>
  );
}

const STEPS = [
  { icon: BadgePercent, title: 'Pick your offer', text: 'Choose the seasonal deal that fits your stay, wedding or celebration.' },
  { icon: Gift, title: 'Copy the promo code', text: 'Enter it when you book a room online, or give it to our events team when you reserve a hall.' },
  { icon: CalendarCheck, title: 'Enjoy the saving', text: 'The discount comes off your price. Room bookings are confirmed as soon as you pay.' },
];

export default function OffersPage() {
  const [filter, setFilter] = useState('');
  const [all, setAll] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => { offerApi.listLive().then(setAll).catch((e) => setError(apiErrorMessage(e))); }, []);

  const offers = useMemo(() => (all ? all.filter((o) => !filter || o.applicableTo === filter || o.applicableTo === 'ALL') : null), [all, filter]);
  const [featured, ...rest] = offers || [];

  return (
    <div className="bg-stone-50">
      <PageBanner
        eyebrow="Exclusive Deals & Promo Codes"
        title="Celebrate Every Season"
        subtitle="Christmas, Avurudu, weddings, batch parties and more – exclusive Sri Lankan celebration offers for your stay, your event and your table."
        image="/images/hotel/ballroom-blue-chandeliers-dinner.jpg"
      />

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="flex flex-wrap justify-center gap-2">
          {FILTERS.map(([v, l]) => (
            <button key={v} type="button" onClick={() => setFilter(v)}
              className={`${filter === v ? 'chip-active' : 'chip-idle'} px-5 py-2`}>{l}</button>
          ))}
        </div>

        {error && <ErrorMessage message={error} />}
        {offers === null && !error && <Loader />}
        {offers?.length === 0 && <EmptyState message="No active offers in this category right now. Please check back soon." />}

        {featured && <div className="mt-10"><Featured offer={featured} /></div>}
        {rest.length > 0 && (
          <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {rest.map((o) => <OfferCard key={o.id} offer={o} />)}
          </div>
        )}

        <section className="mt-16 grid gap-6 md:grid-cols-3">
          {STEPS.map(({ icon: Icon, title, text }, i) => (
            <div key={title} className="card p-6 text-center transition hover:border-hotel-gold hover:shadow-soft">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-hotel-emerald text-hotel-gold"><Icon size={22} /></span>
              <h3 className="mt-4 font-display text-lg font-semibold text-hotel-emerald">{i + 1}. {title}</h3>
              <p className="mt-2 text-sm text-stone-600">{text}</p>
            </div>
          ))}
        </section>

        <section className="mt-12 rounded-3xl bg-gradient-to-r from-hotel-emerald-dark via-hotel-emerald to-royal-600 px-6 py-12 text-center text-white shadow-soft">
          <h2 className="font-display text-3xl font-semibold">Planning something special?</h2>
          <p className="mx-auto mt-3 max-w-xl text-white/80">Tell us about your wedding, reunion or corporate event and we will prepare a personalised quotation.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link to="/halls" className="btn-gold">Browse halls</Link>
            <Link to="/contact" className="btn-ghost-light">Contact us</Link>
          </div>
        </section>
      </div>
    </div>
  );
}
