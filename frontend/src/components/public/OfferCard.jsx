import { discountLabel, fmtDate } from '../../utils/offerFormat';

export default function OfferCard({ offer }) {
  return (
    <article className="overflow-hidden rounded-lg border border-stone-200 bg-white shadow-sm">
      <div className="relative h-44 bg-stone-200">
        {offer.bannerImageUrl && <img src={offer.bannerImageUrl} alt={offer.title} className="h-full w-full object-cover" />}
        <span className="absolute left-3 top-3 rounded-full bg-royal-700 px-3 py-1 text-xs font-bold text-white">{discountLabel(offer)}</span>
      </div>
      <div className="p-5">
        <h3 className="text-lg font-semibold text-stone-900">{offer.title}</h3>
        <p className="mt-2 line-clamp-3 text-sm text-stone-600">{offer.description}</p>
        {offer.promoCode && (
          <p className="mt-3 text-sm text-stone-700">Promo code: <span className="rounded bg-royal-100 px-2 py-0.5 font-mono font-semibold text-royal-800">{offer.promoCode}</span></p>
        )}
        <p className="mt-3 text-xs text-stone-500">Valid {fmtDate(offer.validFrom)} – {fmtDate(offer.validTo)}</p>
      </div>
    </article>
  );
}
