import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Clock, Copy } from 'lucide-react';
import { TARGET, daysLeft, discountLabel, fmtDate } from '../../utils/offerFormat';

export function CopyCode({ code, dark = false }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(code); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { /* clipboard blocked */ }
  };
  return (
    <button type="button" onClick={copy} title="Copy promo code"
      className={`group inline-flex items-center gap-2 rounded-md border border-dashed px-3 py-1.5 font-mono text-sm font-semibold tracking-wider transition ${dark ? 'border-royal-100/60 text-royal-100 hover:bg-white/10' : 'border-royal-600 bg-royal-50 text-royal-800 hover:bg-royal-100'}`}>
      {code}
      {copied ? <Check size={15} className="text-green-600" /> : <Copy size={15} className="opacity-60 group-hover:opacity-100" />}
      <span className="font-sans text-[11px] font-medium opacity-70">{copied ? 'Copied!' : 'Copy'}</span>
    </button>
  );
}

export function EndsBadge({ validTo }) {
  const d = daysLeft(validTo);
  const urgent = d <= 7;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold shadow ${urgent ? 'bg-red-600 text-white' : 'bg-white/90 text-stone-800'}`}>
      <Clock size={13} /> {d === 0 ? 'Ends today' : d === 1 ? '1 day left' : `${d} days left`}
    </span>
  );
}

export default function OfferCard({ offer }) {
  const t = TARGET[offer.applicableTo] || TARGET.ALL;
  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl">
      <div className="relative h-56 overflow-hidden bg-gradient-to-br from-royal-800 to-stone-900">
        {offer.bannerImageUrl && (
          <img src={offer.bannerImageUrl} alt={offer.title} loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/10" />
        <span className="absolute left-0 top-5 rounded-r-full bg-royal-600 py-1.5 pl-4 pr-5 text-sm font-extrabold tracking-wide text-white shadow-lg">{discountLabel(offer)}</span>
        <div className="absolute right-3 top-3"><EndsBadge validTo={offer.validTo} /></div>
        <span className="absolute bottom-3 left-4 rounded bg-black/50 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-royal-100 backdrop-blur">{t.label}</span>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-xl font-bold text-stone-900">{offer.title}</h3>
        <p className="mt-2 flex-1 text-sm leading-relaxed text-stone-600">{offer.description}</p>
        {offer.promoCode && <div className="mt-4"><CopyCode code={offer.promoCode} /></div>}
        <p className="mt-4 text-xs text-stone-500">Valid {fmtDate(offer.validFrom)} – {fmtDate(offer.validTo)}</p>
        <Link to={t.to} className="mt-4 inline-flex items-center justify-center rounded-lg bg-royal-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-royal-800">{t.cta}</Link>
      </div>
    </article>
  );
}
