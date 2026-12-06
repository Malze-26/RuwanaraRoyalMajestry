import { Link, NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';

const PUBLIC_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/rooms', label: 'Rooms' },
  { to: '/halls', label: 'Halls' },
  { to: '/dining', label: 'Restaurant & Bar' },
  { to: '/facilities', label: 'Facilities' },
  { to: '/offers', label: 'Offers' },
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' },
];

export default function PublicLayout() {
  const { isAuthenticated, user, logout } = useAuth();
  const roleName = user?.role?.name;

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F4ED] text-[#26332F]">
      <header className="sticky top-0 z-30 border-b border-[#E8E2D6] bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2 text-lg font-bold tracking-wide text-[#123D35]">
            <span className="h-2.5 w-2.5 rounded-full bg-[#C5A46D]" aria-hidden="true" />
            <span>Ruwanara Royal Majesty</span>
          </Link>

          <nav className="hidden items-center gap-5 md:flex">
            {PUBLIC_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                className={({ isActive }) =>
                  `border-b-2 pb-0.5 text-sm font-medium transition ${
                    isActive
                      ? 'border-[#C5A46D] text-[#123D35]'
                      : 'border-transparent text-[#26332F]/75 hover:text-[#123D35]'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <>
                <Link
                  to={roleName === 'CUSTOMER' ? '/customer/profile' : '/staff'}
                  className="rounded-xl bg-[#123D35] px-3.5 py-1.5 text-sm font-semibold text-[#F7F4ED] transition hover:bg-[#0E2F29]"
                >
                  {roleName === 'CUSTOMER' ? 'My Account' : 'Staff Dashboard'}
                </Link>
                <button
                  type="button"
                  onClick={logout}
                  className="text-sm font-medium text-[#26332F]/75 hover:text-[#123D35]"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="text-sm font-medium text-[#26332F] hover:text-[#123D35]"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="rounded-xl bg-[#123D35] px-3.5 py-1.5 text-sm font-semibold text-[#F7F4ED] transition hover:bg-[#0E2F29]"
                >
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 bg-[#F7F4ED]">
        <Outlet />
      </main>

      <footer className="border-t border-[#C5A46D]/30 bg-[#123D35] py-8 text-[#F7F4ED]/80">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-4 px-4 text-sm sm:flex-row sm:px-6">
          <p>
            &copy; {new Date().getFullYear()}{' '}
            <span className="font-semibold text-[#C5A46D]">Ruwanara Royal Majesty Hotel</span>. All rights reserved.
          </p>
          <div className="flex gap-5">
            <Link to="/about" className="transition hover:text-[#C5A46D]">About</Link>
            <Link to="/contact" className="transition hover:text-[#C5A46D]">Contact &amp; Map</Link>
            <Link to="/offers" className="transition hover:text-[#C5A46D]">Offers</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
