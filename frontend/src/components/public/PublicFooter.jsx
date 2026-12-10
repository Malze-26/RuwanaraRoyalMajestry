import { Link } from 'react-router-dom';
import { Facebook, Instagram, Twitter, Youtube, Linkedin, Globe, MapPin, Phone, Mail } from 'lucide-react';

const SOCIAL_ICONS = {
    facebook: Facebook,
    instagram: Instagram,
    twitter: Twitter,
    x: Twitter,
    youtube: Youtube,
    linkedin: Linkedin,
};

const FOOTER_LINKS = [
    { to: '/about', label: 'About Us' },
    { to: '/facilities', label: 'Facilities' },
    { to: '/gallery', label: 'Gallery' },
    { to: '/faqs', label: 'FAQs' },
    { to: '/contact', label: 'Contact & Map' },
    { to: '/offers', label: 'Offers' },
];

export default function PublicFooter({ hotelInfo, socialLinks }) {
    const hotelName = hotelInfo?.name || 'Ruwanara Royal Majestry';
    const telHref = (phone) => `tel:${String(phone).replace(/[^\d+]/g, '')}`;

    return (
        <footer className="border-t-2 border-hotel-gold/60 bg-hotel-emerald-dark text-white/80">
            <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-3">
                <div>
                    <Link to="/" className="inline-flex items-center gap-3">
                        <img
                            src={hotelInfo?.logoUrl || '/assets/logo.png'}
                            alt={`${hotelName} logo`}
                            className="h-12 w-12 rounded-full object-cover ring-2 ring-hotel-gold/50"
                        />
                        <h3 className="font-display text-xl font-semibold text-white">{hotelName}</h3>
                    </Link>
                    {hotelInfo?.tagline && <p className="mt-3 text-sm">{hotelInfo.tagline}</p>}

                    {socialLinks.length > 0 && (
                        <div className="mt-5 flex gap-3">
                            {socialLinks.map((link) => {
                                const Icon = SOCIAL_ICONS[link.platform.toLowerCase()] || Globe;
                                return (
                                    <a
                                        key={link.id}
                                        href={link.url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        aria-label={link.platform}
                                        className="rounded-full border border-white/30 p-2 transition hover:border-hotel-gold hover:text-hotel-gold"
                                    >
                                        <Icon className="h-4 w-4" />
                                    </a>
                                );
                            })}
                        </div>
                    )}
                </div>

                <div>
                    <h4 className="text-xs font-semibold uppercase tracking-[0.25em] text-hotel-gold">Quick Links</h4>
                    <ul className="mt-4 grid grid-cols-2 gap-2 text-sm">
                        {FOOTER_LINKS.map((link) => (
                            <li key={link.to}>
                                <Link to={link.to} className="transition hover:text-hotel-gold">
                                    {link.label}
                                </Link>
                            </li>
                        ))}
                    </ul>
                </div>

                <div>
                    <h4 className="text-xs font-semibold uppercase tracking-[0.25em] text-hotel-gold">Contact</h4>
                    {hotelInfo ? (
                        <ul className="mt-4 space-y-3 text-sm">
                            <li className="flex gap-2">
                                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-hotel-gold" />
                                <span>
                                    {[hotelInfo.address, hotelInfo.city, hotelInfo.country].filter(Boolean).join(', ')}
                                </span>
                            </li>
                            <li className="flex gap-2">
                                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-hotel-gold" />
                                <span>
                                    <a href={telHref(hotelInfo.phone1)} className="hover:text-hotel-gold">
                                        {hotelInfo.phone1}
                                    </a>
                                    {hotelInfo.phone2 && (
                                        <>
                                            {' / '}
                                            <a href={telHref(hotelInfo.phone2)} className="hover:text-hotel-gold">
                                                {hotelInfo.phone2}
                                            </a>
                                        </>
                                    )}
                                </span>
                            </li>
                            <li className="flex gap-2">
                                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-hotel-gold" />
                                <a href={`mailto:${hotelInfo.email}`} className="hover:text-hotel-gold">
                                    {hotelInfo.email}
                                </a>
                            </li>
                        </ul>
                    ) : (
                        <p className="mt-4 text-sm">Contact details are coming soon.</p>
                    )}
                </div>
            </div>

            <div className="border-t border-white/10 py-4 text-center text-xs text-white/60">
                &copy; {new Date().getFullYear()} {hotelName}. All rights reserved.
            </div>
        </footer>
    );
}