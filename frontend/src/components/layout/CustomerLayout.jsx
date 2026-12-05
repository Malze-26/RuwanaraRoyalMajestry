import { Link, NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import NotificationBell from '../common/NotificationBell';

const CUSTOMER_LINKS = [
  { to: '/customer/dashboard', label: 'Dashboard' },
  { to: '/customer/profile', label: 'My Profile' },
  { to: '/customer/room-bookings', label: 'Room Bookings' },
  { to: '/customer/hall-reservations', label: 'Hall Reservations' },
  { to: '/customer/payments', label: 'Payments' },
  { to: '/customer/notifications', label: 'Notifications' },
  { to: '/customer/feedback', label: 'Feedback & Enquiries' },
];

export default function CustomerLayout() {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen bg-stone-50">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <Link to="/" className="font-semibold text-royal-800">
            Ruwanara Royal Majesty — Customer Portal
          </Link>
          <div className="flex items-center gap-4 text-sm">
            <NotificationBell />
            <span className="text-stone-600">{user?.email}</span>
            <button
              type="button"
              onClick={logout}
              className="rounded border border-stone-300 px-3 py-1 text-stone-700 hover:bg-stone-100"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 py-6 sm:px-6 md:grid-cols-4">
        <aside className="rounded-lg border border-stone-200 bg-white p-4">
          <nav className="flex flex-col gap-1">
            {CUSTOMER_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `rounded-md px-3 py-2 text-sm font-medium ${
                    isActive
                      ? 'bg-royal-50 text-royal-800'
                      : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </aside>

        <section className="rounded-lg border border-stone-200 bg-white p-6 md:col-span-3">
          <Outlet />
        </section>
      </div>
    </div>
  );
}
