import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BadgePercent, CalendarCheck, Gift } from 'lucide-react';
import { offerApi, apiErrorMessage } from '../../api/offerApi';
import OfferCard, { CopyCode, EndsBadge } from '../../components/public/OfferCard';
import { TARGET, discountLabel, fmtDate } from '../../utils/offerFormat';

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
          <h2 className="mt-5 text-3xl font-extrabold leading-tight md:text-5xl">{offer.title}</h2>
          <p className="mt-4 max-w-lg text-base leading-relaxed text-stone-200">{offer.description}</p>
          <p className="mt-5 text-5xl font-black text-[#C5A46D]">{discountLabel(offer)}</p>
          <div className="mt-6 flex flex-wrap items-center gap-4">
            <Link to={t.to} className="rounded-xl bg-[#C5A46D] px-6 py-3 text-sm font-semibold text-[#123D35] hover:bg-[#d4b782]">{t.cta}</Link>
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
  { icon: Gift, title: 'Copy the promo code', text: 'Use the code when you submit your room booking or hall reservation request.' },
  { icon: CalendarCheck, title: 'We confirm it', text: 'Our team reviews your request and confirms it with the discount applied.' },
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
      <header className="relative overflow-hidden bg-stone-900 py-16 text-center text-white">
        <img src="/images/hotel/exterior-facade-signage.jpg" alt="" className="absolute inset-0 h-full w-full object-cover opacity-25" />
        <div className="absolute inset-0 bg-gradient-to-b from-stone-900/40 to-stone-900" />
        <div className="relative mx-auto max-w-3xl px-4">
          <p className="text-sm font-semibold uppercase tracking-[0.3em] text-[#C5A46D]">Ruwanara Royal Majestry</p>
          <h1 className="mt-3 text-4xl font-extrabold md:text-6xl">Celebrate Every Season</h1>
          <p className="mt-4 text-lg text-stone-300">Christmas, Avurudu, weddings, batch parties and more – exclusive Sri Lankan celebration offers for your stay, your event and your table.</p>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="flex flex-wrap justify-center gap-2">
          {FILTERS.map(([v, l]) => (
            <button key={v} type="button" onClick={() => setFilter(v)}
              className={`rounded-full px-5 py-2 text-sm font-semibold transition ${filter === v ? 'bg-royal-700 text-white shadow' : 'border border-stone-300 bg-white text-stone-700 hover:bg-stone-100'}`}>{l}</button>
          ))}
        </div>

        {error && <p className="mt-8 text-center text-sm text-red-700">{error}</p>}
        {offers === null && !error && <p className="mt-8 text-center text-sm text-stone-500">Loading offers...</p>}
        {offers?.length === 0 && <p className="mt-10 text-center text-stone-500">No active offers in this category right now. Please check back soon.</p>}

        {featured && <div className="mt-10"><Featured offer={featured} /></div>}
        {rest.length > 0 && (
          <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {rest.map((o) => <OfferCard key={o.id} offer={o} />)}
          </div>
        )}

        <section className="mt-16 grid gap-6 md:grid-cols-3">
          {STEPS.map(({ icon: Icon, title, text }, i) => (
            <div key={title} className="rounded-2xl border border-stone-200 bg-white p-6 text-center shadow-sm">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-royal-100 text-royal-800"><Icon size={24} /></span>
              <h3 className="mt-4 font-semibold text-stone-900">{i + 1}. {title}</h3>
              <p className="mt-2 text-sm text-stone-600">{text}</p>
            </div>
          ))}
        </section>

        <section className="mt-12 rounded-2xl bg-royal-800 px-6 py-10 text-center text-white">
          <h2 className="text-2xl font-bold">Planning something special?</h2>
          <p className="mx-auto mt-2 max-w-xl text-royal-100">Tell us about your wedding, reunion or corporate event and we will prepare a personalised quotation.</p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Link to="/halls" className="rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-royal-800 hover:bg-royal-50">Browse halls</Link>
            <Link to="/contact" className="rounded-lg border border-white/60 px-5 py-2.5 text-sm font-semibold hover:bg-white/10">Contact us</Link>
          </div>
        </section>
      </div>
    </div>
  );
}
