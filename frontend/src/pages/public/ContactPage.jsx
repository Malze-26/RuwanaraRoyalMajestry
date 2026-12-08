import { useState } from 'react';
import { MapPin, Phone, Mail, Clock } from 'lucide-react';
import useFetch from '../../hooks/useFetch';
import { getHotelInfo, createEnquiry } from '../../api/publicApi';
import { getErrorMessage, getFieldErrors } from '../../utils/getErrorMessage';
import PageBanner from '../../components/public/PageBanner';
import { Loader } from '../../components/public/StatusViews';

const EMPTY_FORM = { name: '', email: '', phone: '', subject: '', message: '' };

const inputClass =
    'mt-1 w-full rounded-md border border-hotel-beige bg-white px-3 py-2 text-sm focus:border-hotel-gold focus:outline-none focus:ring-1 focus:ring-hotel-gold';

export default function ContactPage() {
    const { data: hotelInfo, loading } = useFetch(getHotelInfo, []);
    const [form, setForm] = useState(EMPTY_FORM);
    const [status, setStatus] = useState('idle'); // idle | sending | success | error
    const [errorMessage, setErrorMessage] = useState('');
    const [fieldErrors, setFieldErrors] = useState({});

    const handleChange = (event) => {
        const { name, value } = event.target;
        setForm((current) => ({ ...current, [name]: value }));
        setFieldErrors((current) => ({ ...current, [name]: undefined }));
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        setStatus('sending');
        setErrorMessage('');
        setFieldErrors({});

        try {
            await createEnquiry(form);
            setForm(EMPTY_FORM);
            setStatus('success');
        } catch (error) {
            setFieldErrors(getFieldErrors(error));
            setErrorMessage(getErrorMessage(error));
            setStatus('error');
        }
    };

    if (loading) return <Loader fullPage />;

    const mapUrl = hotelInfo?.mapEmbedUrl?.startsWith('https://') ? hotelInfo.mapEmbedUrl : null;
    const telHref = (phone) => `tel:${String(phone).replace(/[^\d+]/g, '')}`;

    return (
        <div>
            <PageBanner title="Contact Us" subtitle="We would love to hear from you." />

            <section className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2">
                <div>
                    <h2 className="font-display text-2xl font-semibold text-hotel-emerald">Get in Touch</h2>
                    {hotelInfo ? (
                        <ul className="mt-6 space-y-5 text-sm">
                            <li className="flex gap-3">
                                <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-hotel-gold" aria-hidden="true" />
                                <span>
                                    {[hotelInfo.address, hotelInfo.city, hotelInfo.country].filter(Boolean).join(', ')}
                                </span>
                            </li>
                            <li className="flex gap-3">
                                <Phone className="mt-0.5 h-5 w-5 shrink-0 text-hotel-gold" aria-hidden="true" />
                                <span>
                                    <a href={telHref(hotelInfo.phone1)} className="hover:text-hotel-gold-dark">
                                        {hotelInfo.phone1}
                                    </a>
                                    {hotelInfo.phone2 && (
                                        <>
                                            {' / '}
                                            <a href={telHref(hotelInfo.phone2)} className="hover:text-hotel-gold-dark">
                                                {hotelInfo.phone2}
                                            </a>
                                        </>
                                    )}
                                </span>
                            </li>
                            <li className="flex gap-3">
                                <Mail className="mt-0.5 h-5 w-5 shrink-0 text-hotel-gold" aria-hidden="true" />
                                <a href={`mailto:${hotelInfo.email}`} className="hover:text-hotel-gold-dark">
                                    {hotelInfo.email}
                                </a>
                            </li>
                            {(hotelInfo.checkInTime || hotelInfo.checkOutTime) && (
                                <li className="flex gap-3">
                                    <Clock className="mt-0.5 h-5 w-5 shrink-0 text-hotel-gold" aria-hidden="true" />
                                    <span>
                                        Check-in {hotelInfo.checkInTime || '--'} &middot; Check-out {hotelInfo.checkOutTime || '--'}
                                    </span>
                                </li>
                            )}
                        </ul>
                    ) : (
                        <p className="mt-6 text-sm text-hotel-charcoal/70">Contact details are coming soon.</p>
                    )}

                    {mapUrl && (
                        <iframe
                            title="Hotel location map"
                            src={mapUrl}
                            loading="lazy"
                            referrerPolicy="no-referrer-when-downgrade"
                            className="mt-8 h-72 w-full rounded-lg border border-hotel-beige"
                        />
                    )}
                </div>

                <form
                    onSubmit={handleSubmit}
                    noValidate
                    className="rounded-lg border border-hotel-beige bg-white p-6 shadow-sm"
                >
                    <h2 className="font-display text-2xl font-semibold text-hotel-emerald">Send an Enquiry</h2>

                    {status === 'success' && (
                        <p className="mt-4 rounded-md border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-800" role="status">
                            Thank you! Your enquiry has been received and we will get back to you soon.
                        </p>
                    )}
                    {status === 'error' && (
                        <p className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
                            {errorMessage}
                        </p>
                    )}

                    <div className="mt-5 grid gap-4 sm:grid-cols-2">
                        <label className="block text-sm font-medium">
                            Name *
                            <input name="name" value={form.name} onChange={handleChange} className={inputClass} maxLength={120} />
                            {fieldErrors.name && <span className="mt-1 block text-xs text-red-600">{fieldErrors.name}</span>}
                        </label>
                        <label className="block text-sm font-medium">
                            Email *
                            <input type="email" name="email" value={form.email} onChange={handleChange} className={inputClass} maxLength={150} />
                            {fieldErrors.email && <span className="mt-1 block text-xs text-red-600">{fieldErrors.email}</span>}
                        </label>
                    </div>

                    <label className="mt-4 block text-sm font-medium">
                        Phone
                        <input name="phone" value={form.phone} onChange={handleChange} className={inputClass} maxLength={30} />
                        {fieldErrors.phone && <span className="mt-1 block text-xs text-red-600">{fieldErrors.phone}</span>}
                    </label>

                    <label className="mt-4 block text-sm font-medium">
                        Subject *
                        <input name="subject" value={form.subject} onChange={handleChange} className={inputClass} maxLength={180} />
                        {fieldErrors.subject && <span className="mt-1 block text-xs text-red-600">{fieldErrors.subject}</span>}
                    </label>

                    <label className="mt-4 block text-sm font-medium">
                        Message *
                        <textarea name="message" rows={5} value={form.message} onChange={handleChange} className={inputClass} maxLength={5000} />
                        {fieldErrors.message && <span className="mt-1 block text-xs text-red-600">{fieldErrors.message}</span>}
                    </label>

                    <button
                        type="submit"
                        disabled={status === 'sending'}
                        className="mt-6 w-full rounded-md bg-hotel-emerald px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-hotel-emerald-dark disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {status === 'sending' ? 'Sending...' : 'Send Enquiry'}
                    </button>
                </form>
            </section>
        </div>
    );
}