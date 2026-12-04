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
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
          <Link to="/" className="text-lg font-bold tracking-wide text-royal-800">
            Ruwanara Royal Majesty
          </Link>

          <nav className="hidden items-center gap-5 md:flex">
            {PUBLIC_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                className={({ isActive }) =>
                  `text-sm font-medium transition ${
                    isActive ? 'text-royal-700' : 'text-stone-600 hover:text-stone-900'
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
                  className="rounded-md bg-royal-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-royal-800"
                >
                  {roleName === 'CUSTOMER' ? 'My Account' : 'Staff Dashboard'}
                </Link>
                <button
                  type="button"
                  onClick={logout}
                  className="text-sm font-medium text-stone-600 hover:text-stone-900"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="text-sm font-medium text-stone-700 hover:text-stone-900"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="rounded-md bg-royal-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-royal-800"
                >
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-stone-200 bg-stone-900 py-8 text-stone-300">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-4 px-4 text-sm sm:flex-row sm:px-6">
          <p>&copy; {new Date().getFullYear()} Ruwanara Royal Majesty Hotel. All rights reserved.</p>
          <div className="flex gap-4">
            <Link to="/about" className="hover:text-white">About</Link>
            <Link to="/contact" className="hover:text-white">Contact &amp; Map</Link>
            <Link to="/offers" className="hover:text-white">Offers</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
