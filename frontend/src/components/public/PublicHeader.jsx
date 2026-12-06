import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';

const PUBLIC_LINKS = [
    { to: '/', label: 'Home' },
    { to: '/rooms', label: 'Rooms' },
    { to: '/halls', label: 'Halls' },
    { to: '/dining', label: 'Restaurant & Bar' },
    { to: '/facilities', label: 'Facilities' },
    { to: '/gallery', label: 'Gallery' },
    { to: '/offers', label: 'Offers' },
    { to: '/about', label: 'About' },
    { to: '/contact', label: 'Contact' },
];

export default function PublicHeader({ hotelInfo }) {
    const [open, setOpen] = useState(false);
    const { isAuthenticated, user, logout } = useAuth();
    const roleName = user?.role?.name;
    const hotelName = hotelInfo?.name || 'Ruwanara Royal Majesty';

    const desktopLinkClass = ({ isActive }) =>
        `text-sm font-medium transition ${isActive ? 'text-hotel-gold-dark' : 'text-hotel-charcoal hover:text-hotel-emerald'
        }`;

    const accountLink = (
        <Link
            to={roleName === 'CUSTOMER' ? '/customer/profile' : '/staff'}
            onClick={() => setOpen(false)}
            className="rounded-md bg-hotel-emerald px-3 py-1.5 text-sm font-medium text-white transition hover:bg-hotel-emerald-dark"
        >
            {roleName === 'CUSTOMER' ? 'My Account' : 'Staff Dashboard'}
        </Link>
    );

    return (
        <header className="sticky top-0 z-40 border-b border-hotel-beige bg-white/95 backdrop-blur">
            <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
                <Link to="/" className="flex items-center gap-2.5">
                    <img
                        src={hotelInfo?.logoUrl || '/assets/logo.png'}
                        alt={`${hotelName} logo`}
                        className="h-10 w-10 rounded-full object-cover shadow-sm"
                    />
                    <span className="font-display text-lg font-semibold tracking-wide text-hotel-emerald">
                        {hotelName}
                    </span>
                </Link>

                <nav className="hidden items-center gap-5 lg:flex" aria-label="Main navigation">
                    {PUBLIC_LINKS.map((link) => (
                        <NavLink key={link.to} to={link.to} end={link.to === '/'} className={desktopLinkClass}>
                            {link.label}
                        </NavLink>
                    ))}
                </nav>

                <div className="hidden items-center gap-3 lg:flex">
                    {isAuthenticated ? (
                        <>
                            {accountLink}
                            <button
                                type="button"
                                onClick={logout}
                                className="text-sm font-medium text-hotel-charcoal hover:text-hotel-emerald"
                            >
                                Logout
                            </button>
                        </>
                    ) : (
                        <>
                            <Link to="/login" className="text-sm font-medium text-hotel-charcoal hover:text-hotel-emerald">
                                Login
                            </Link>
                            <Link
                                to="/register"
                                className="rounded-md bg-hotel-emerald px-3 py-1.5 text-sm font-medium text-white transition hover:bg-hotel-emerald-dark"
                            >
                                Register
                            </Link>
                        </>
                    )}
                </div>

                <button
                    type="button"
                    onClick={() => setOpen((value) => !value)}
                    className="rounded-md p-2 text-hotel-emerald lg:hidden"
                    aria-label={open ? 'Close menu' : 'Open menu'}
                    aria-expanded={open}
                >
                    {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
                </button>
            </div>

            {open && (
                <div className="border-t border-hotel-beige bg-white lg:hidden">
                    <nav className="mx-auto flex max-w-7xl flex-col px-4 py-3 sm:px-6" aria-label="Mobile navigation">
                        {PUBLIC_LINKS.map((link) => (
                            <NavLink
                                key={link.to}
                                to={link.to}
                                end={link.to === '/'}
                                onClick={() => setOpen(false)}
                                className={({ isActive }) =>
                                    `border-b border-hotel-beige/60 py-2.5 text-sm font-medium ${isActive ? 'text-hotel-gold-dark' : 'text-hotel-charcoal'
                                    }`
                                }
                            >
                                {link.label}
                            </NavLink>
                        ))}
                        <div className="flex items-center gap-4 pt-4">
                            {isAuthenticated ? (
                                <>
                                    {accountLink}
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setOpen(false);
                                            logout();
                                        }}
                                        className="text-sm font-medium text-hotel-charcoal"
                                    >
                                        Logout
                                    </button>
                                </>
                            ) : (
                                <>
                                    <Link
                                        to="/login"
                                        onClick={() => setOpen(false)}
                                        className="text-sm font-medium text-hotel-charcoal"
                                    >
                                        Login
                                    </Link>
                                    <Link
                                        to="/register"
                                        onClick={() => setOpen(false)}
                                        className="rounded-md bg-hotel-emerald px-3 py-1.5 text-sm font-medium text-white"
                                    >
                                        Register
                                    </Link>
                                </>
                            )}
                        </div>
                    </nav>
                </div>
            )}
        </header>
    );
}