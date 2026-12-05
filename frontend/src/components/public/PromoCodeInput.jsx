import { useState } from 'react';
import { Tag, X } from 'lucide-react';
import { offerApi, apiErrorMessage } from '../../api/offerApi';

/**
 * "Have a promo code?" box for booking / reservation forms (Members 4 & 5).
 *
 *   <PromoCodeInput service="ROOMS" amount={estimatedTotal} onChange={setPromo} />
 *
 * onChange receives null (no/removed code) or { promoCode, discountAmount, finalAmount, offer }.
 * The backend must still re-validate the code and recalculate the price on submit
 * (use validatePromoCode from services/offer.service.js) - this widget is only a preview.
 */
export default function PromoCodeInput({ service, amount, onChange }) {
  const [code, setCode] = useState('');
  const [applied, setApplied] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const apply = async () => {
    setError('');
    if (!code.trim()) return;
    if (!(amount > 0)) { setError('Enter your dates / details first so we can calculate the discount.'); return; }
    setBusy(true);
    try {
      const r = await offerApi.validateCode(code.trim(), service, amount);
      const result = { promoCode: r.offer.promoCode, discountAmount: r.discountAmount, finalAmount: r.finalAmount, offer: r.offer };
      setApplied(result); onChange?.(result);
    } catch (e) { setApplied(null); onChange?.(null); setError(apiErrorMessage(e)); } finally { setBusy(false); }
  };

  const remove = () => { setApplied(null); setCode(''); setError(''); onChange?.(null); };

  if (applied) {
    return (
      <div className="flex items-center justify-between rounded-lg border border-green-300 bg-green-50 px-3 py-2 text-sm text-green-900">
        <span className="flex items-center gap-2"><Tag size={16} /> <strong>{applied.promoCode}</strong> applied: -LKR {applied.discountAmount.toLocaleString('en-LK')}</span>
        <button type="button" onClick={remove} aria-label="Remove promo code" className="rounded p-1 hover:bg-green-100"><X size={16} /></button>
      </div>
    );
  }

  return (
    <div>
      <div className="flex gap-2">
        <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), apply())}
          placeholder="Promo code" className="w-full rounded border border-stone-300 px-3 py-2 text-sm uppercase tracking-wider" />
        <button type="button" onClick={apply} disabled={busy} className="rounded bg-royal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-royal-800 disabled:opacity-50">{busy ? '...' : 'Apply'}</button>
      </div>
      {error && <p className="mt-1 text-xs text-red-700">{error}</p>}
    </div>
  );
}
