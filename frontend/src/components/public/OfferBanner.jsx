import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { offerApi } from '../../api/offerApi';
import { discountLabel } from '../../utils/offerFormat';

/**
 * Promotional banner carousel built from live offers that have a bannerImageUrl.
 * Member 1: drop <OfferBanner /> into HomePage. Renders nothing when there are no live offers.
 */
export default function OfferBanner() {
  const [slides, setSlides] = useState([]);
  const [i, setI] = useState(0);

  useEffect(() => {
    offerApi.listLive().then((list) => setSlides(list.filter((o) => o.bannerImageUrl))).catch(() => {});
  }, []);

  useEffect(() => {
    if (slides.length < 2) return undefined;
    const t = setInterval(() => setI((x) => (x + 1) % slides.length), 5000);
    return () => clearInterval(t);
  }, [slides.length]);

  if (!slides.length) return null;
  return (
    <section className="relative h-72 overflow-hidden bg-stone-900 md:h-96">
      {slides.map((o, idx) => (
        <div key={o.id} className={`absolute inset-0 transition-opacity duration-700 ${idx === i ? 'opacity-100' : 'pointer-events-none opacity-0'}`}>
          <img src={o.bannerImageUrl} alt={o.title} className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-stone-900/90 via-stone-900/40 to-transparent" />
          <div className="absolute bottom-8 left-6 right-6 max-w-xl text-white md:left-16">
            <span className="rounded-full bg-[#C5A46D] px-3 py-1 text-xs font-bold text-[#123D35]">{discountLabel(o)}</span>
            <h2 className="mt-3 text-3xl font-bold md:text-4xl">{o.title}</h2>
            <Link to="/offers" className="mt-4 inline-block rounded-xl bg-[#C5A46D] px-5 py-2 text-sm font-semibold text-[#123D35] hover:bg-[#d4b782]">View offer</Link>
          </div>
        </div>
      ))}
      {slides.length > 1 && (
        <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-2">
          {slides.map((o, idx) => (
            <button key={o.id} type="button" onClick={() => setI(idx)} aria-label={`Slide ${idx + 1}`} className={`h-2 rounded-full transition-all ${idx === i ? 'w-6 bg-[#C5A46D]' : 'w-2 bg-white/60'}`} />
          ))}
        </div>
      )}
    </section>
  );
}
