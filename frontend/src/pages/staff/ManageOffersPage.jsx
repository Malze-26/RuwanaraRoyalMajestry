import { useCallback, useEffect, useState } from 'react';
import { offerApi, apiErrorMessage } from '../../api/offerApi';
import { discountLabel, fmtDate, toInputDate } from '../../utils/offerFormat';

const EMPTY = { title: '', description: '', bannerImageUrl: '', discountType: 'PERCENTAGE', discountValue: '', promoCode: '', applicableTo: 'ALL', validFrom: '', validTo: '', isActive: true };
const STATUS_STYLE = { LIVE: 'bg-green-100 text-green-800', SCHEDULED: 'bg-blue-100 text-blue-800', INACTIVE: 'bg-stone-200 text-stone-700', EXPIRED: 'bg-red-100 text-red-800' };

export default function ManageOffersPage() {
  const [offers, setOffers] = useState([]);
  const [audience, setAudience] = useState(null);
  const [form, setForm] = useState(null);
  const [editId, setEditId] = useState(null);
  const [formError, setFormError] = useState('');
  const [msg, setMsg] = useState({ type: '', text: '' });

  const load = useCallback(async () => {
    try {
      setOffers(await offerApi.listManage());
      setAudience((await offerApi.audience()).optedInCustomers);
    } catch (e) { setMsg({ type: 'error', text: apiErrorMessage(e) }); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const openNew = () => { setForm(EMPTY); setEditId(null); setFormError(''); };
  const openEdit = (o) => {
    setForm({ ...EMPTY, ...o, bannerImageUrl: o.bannerImageUrl || '', promoCode: o.promoCode || '', validFrom: toInputDate(o.validFrom), validTo: toInputDate(o.validTo) });
    setEditId(o.id); setFormError('');
  };

  const save = async (e) => {
    e.preventDefault();
    const payload = {
      title: form.title, description: form.description, bannerImageUrl: form.bannerImageUrl, promoCode: form.promoCode,
      discountType: form.discountType, discountValue: form.discountValue, applicableTo: form.applicableTo, isActive: form.isActive,
      validFrom: form.validFrom ? new Date(`${form.validFrom}T00:00:00`).toISOString() : '',
      validTo: form.validTo ? new Date(`${form.validTo}T23:59:59`).toISOString() : '',
    };
    try {
      if (editId) await offerApi.update(editId, payload); else await offerApi.create(payload);
      setForm(null); setMsg({ type: 'ok', text: 'Offer saved.' }); load();
    } catch (err) { setFormError(apiErrorMessage(err)); }
  };

  const run = async (fn, okText) => {
    try { const r = await fn(); setMsg({ type: 'ok', text: okText(r) }); load(); } catch (e) { setMsg({ type: 'error', text: apiErrorMessage(e) }); }
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-stone-900">Offers &amp; Marketing</h1>
          {audience !== null && <p className="text-sm text-stone-500">{audience} customer(s) opted in to promotional emails</p>}
        </div>
        <button type="button" onClick={openNew} className="rounded-md bg-royal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-royal-800">+ New offer</button>
      </div>

      {msg.text && <p className={`mt-4 rounded px-3 py-2 text-sm ${msg.type === 'error' ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-800'}`}>{msg.text}</p>}

      <div className="mt-5 overflow-x-auto rounded-lg border border-stone-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-stone-900 text-stone-100"><tr>{['Offer', 'Discount', 'Applies to', 'Valid', 'Status', 'Actions'].map((h) => <th key={h} className="px-4 py-3 font-medium">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-stone-100">
            {offers.length === 0 && <tr><td colSpan="6" className="p-6 text-center text-stone-500">No offers yet.</td></tr>}
            {offers.map((o) => (
              <tr key={o.id}>
                <td className="px-4 py-3"><div className="flex items-center gap-3">{o.bannerImageUrl ? <img src={o.bannerImageUrl} alt="" className="h-10 w-14 rounded object-cover" /> : <span className="h-10 w-14 rounded bg-stone-200" />}<div><p className="font-medium text-stone-900">{o.title}</p>{o.promoCode && <p className="font-mono text-xs text-stone-500">{o.promoCode}</p>}</div></div></td>
                <td className="px-4 py-3">{discountLabel(o)}</td>
                <td className="px-4 py-3">{o.applicableTo}</td>
                <td className="whitespace-nowrap px-4 py-3">{fmtDate(o.validFrom)} – {fmtDate(o.validTo)}</td>
                <td className="px-4 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_STYLE[o.status]}`}>{o.status}</span></td>
                <td className="space-x-3 whitespace-nowrap px-4 py-3">
                  <button type="button" className="font-medium text-royal-700 hover:underline" onClick={() => run(() => offerApi.setActive(o.id, !o.isActive), () => (o.isActive ? 'Offer deactivated.' : 'Offer activated.'))}>{o.isActive ? 'Deactivate' : 'Activate'}</button>
                  <button type="button" className="hover:underline" onClick={() => openEdit(o)}>Edit</button>
                  {o.status === 'LIVE' && (
                    <button type="button" className="text-royal-800 hover:underline" onClick={() => { if (window.confirm(`Email "${o.title}" to ${audience ?? 'all'} opted-in customer(s)?`)) run(() => offerApi.sendCampaign(o.id), (r) => `Sent to ${r.emailed} of ${r.recipients} opted-in customers.`); }}>Send email</button>
                  )}
                  <button type="button" className="text-red-700 hover:underline" onClick={() => { if (window.confirm(`Delete "${o.title}"?`)) run(() => offerApi.remove(o.id), () => 'Offer deleted.'); }}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {form && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form onSubmit={save} className="max-h-[90vh] w-full max-w-xl space-y-3 overflow-y-auto rounded-xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-bold text-stone-900">{editId ? 'Edit offer' : 'New offer'}</h2>
            {formError && <p className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</p>}
            <input className="w-full rounded border border-stone-300 px-3 py-2 text-sm" placeholder="Title (e.g. Weekend Spa & Stay Getaway)" value={form.title} onChange={set('title')} required />
            <textarea className="w-full rounded border border-stone-300 px-3 py-2 text-sm" rows="3" placeholder="Description" value={form.description} onChange={set('description')} required />
            <input className="w-full rounded border border-stone-300 px-3 py-2 text-sm" placeholder="Banner image: https://... or /assets/halls/kings-court.jpg" value={form.bannerImageUrl} onChange={set('bannerImageUrl')} />
            <div className="grid grid-cols-2 gap-3">
              <select className="rounded border border-stone-300 px-3 py-2 text-sm" value={form.discountType} onChange={set('discountType')}><option value="PERCENTAGE">Percentage %</option><option value="FIXED_AMOUNT">Fixed amount (LKR)</option></select>
              <input className="rounded border border-stone-300 px-3 py-2 text-sm" type="number" min="0" step="0.01" placeholder="Discount value" value={form.discountValue} onChange={set('discountValue')} required />
              <input className="rounded border border-stone-300 px-3 py-2 text-sm" placeholder="Promo code (optional)" value={form.promoCode} onChange={set('promoCode')} />
              <select className="rounded border border-stone-300 px-3 py-2 text-sm" value={form.applicableTo} onChange={set('applicableTo')}><option value="ALL">All services</option><option value="ROOMS">Rooms</option><option value="HALLS">Halls &amp; events</option><option value="DINING">Dining</option></select>
              <label className="text-xs text-stone-500">Valid from<input className="mt-1 w-full rounded border border-stone-300 px-3 py-2 text-sm text-stone-900" type="date" value={form.validFrom} onChange={set('validFrom')} required /></label>
              <label className="text-xs text-stone-500">Valid to<input className="mt-1 w-full rounded border border-stone-300 px-3 py-2 text-sm text-stone-900" type="date" value={form.validTo} onChange={set('validTo')} required /></label>
            </div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.isActive} onChange={set('isActive')} /> Active (visible to customers within the date range)</label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" className="rounded border border-stone-300 px-4 py-2 text-sm" onClick={() => setForm(null)}>Cancel</button>
              <button type="submit" className="rounded bg-royal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-royal-800">Save</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
