import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import AccountMenu from '../common/AccountMenu';
import NotificationBell from '../common/NotificationBell';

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
    const hotelName = hotelInfo?.name || 'Ruwanara Royal Majestry';

    const desktopLinkClass = ({ isActive }) =>
        `relative whitespace-nowrap py-1 text-sm font-medium transition after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:rounded-full after:bg-hotel-gold after:transition-transform after:duration-300 ${isActive
            ? 'text-hotel-emerald after:scale-x-100'
            : 'text-hotel-charcoal/80 after:scale-x-0 hover:text-hotel-emerald hover:after:scale-x-100'
        }`;

    const accountLink = (
        <Link
            to={roleName === 'CUSTOMER' ? '/customer/dashboard' : '/staff'}
            onClick={() => setOpen(false)}
            className="btn-primary px-4 py-2"
        >
            {roleName === 'CUSTOMER' ? 'Account Dashboard' : 'Staff Dashboard'}
        </Link>
    );

    return (
        <header className="sticky top-0 z-40 border-b border-hotel-beige bg-white/95 backdrop-blur">
            <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
                <Link to="/" className="flex items-center gap-2.5">
                    <img
                        src={hotelInfo?.logoUrl || '/assets/logo.png'}
                        alt={`${hotelName} logo`}
                        className="h-10 w-10 rounded-full object-cover shadow-sm ring-1 ring-hotel-gold/40"
                    />
                    <span className="font-display text-lg font-semibold leading-tight tracking-wide text-hotel-emerald">
                        {hotelName}
                    </span>
                </Link>

                <nav className="hidden items-center gap-4 lg:flex xl:gap-6" aria-label="Main navigation">
                    {PUBLIC_LINKS.map((link) => (
                        <NavLink key={link.to} to={link.to} end={link.to === '/'} className={desktopLinkClass}>
                            {link.label}
                        </NavLink>
                    ))}
                </nav>

                <div className="hidden items-center gap-3 lg:flex">
                    {isAuthenticated ? (
                        <>
                            {roleName === 'CUSTOMER' && <NotificationBell />}
                            <AccountMenu />
                        </>
                    ) : (
                        <>
                            <AccountMenu />
                            <Link to="/login" className="text-sm font-medium text-hotel-charcoal hover:text-hotel-emerald">
                                Login
                            </Link>
                            <Link to="/register" className="btn-primary px-4 py-2">
                                Register
                            </Link>
                        </>
                    )}
                </div>

                <div className="flex items-center gap-2 lg:hidden">
                    <AccountMenu onAction={() => setOpen(false)} />
                    <button
                        type="button"
                        onClick={() => setOpen((value) => !value)}
                        className="rounded-xl p-2 text-hotel-emerald transition hover:bg-hotel-ivory"
                        aria-label={open ? 'Close menu' : 'Open menu'}
                        aria-expanded={open}
                    >
                        {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
                    </button>
                </div>
            </div>

            {open && (
                <div className="border-t border-hotel-beige bg-white shadow-soft lg:hidden">
                    <nav className="mx-auto flex max-w-7xl flex-col px-4 py-3 sm:px-6" aria-label="Mobile navigation">
                        {PUBLIC_LINKS.map((link) => (
                            <NavLink
                                key={link.to}
                                to={link.to}
                                end={link.to === '/'}
                                onClick={() => setOpen(false)}
                                className={({ isActive }) =>
                                    `-mx-2 rounded-lg border-l-2 px-3 py-2.5 text-sm font-medium transition ${isActive
                                        ? 'border-hotel-gold bg-hotel-ivory text-hotel-emerald'
                                        : 'border-transparent text-hotel-charcoal hover:bg-hotel-ivory/60'
                                    }`
                                }
                            >
                                {link.label}
                            </NavLink>
                        ))}
                        <div className="flex flex-wrap items-center gap-4 pt-4">
                            {isAuthenticated ? (
                                <>
                                    {accountLink}
                                    {roleName === 'CUSTOMER' && (
                                        <Link
                                            to="/customer/profile"
                                            onClick={() => setOpen(false)}
                                            className="text-sm font-medium text-hotel-charcoal hover:text-hotel-emerald"
                                        >
                                            My Profile
                                        </Link>
                                    )}
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setOpen(false);
                                            logout();
                                        }}
                                        className="text-sm font-medium text-rose-700"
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
                                        className="btn-primary px-4 py-2"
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