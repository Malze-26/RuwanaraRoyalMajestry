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
    <div className="min-h-screen bg-[#F7F4ED] text-[#26332F]">
      <header className="border-b border-[#E8E2D6] bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5 font-bold text-[#123D35]">
            <img
              src="/assets/logo.png"
              alt="Ruwanara Royal Majestry logo"
              className="h-9 w-9 rounded-full object-cover shadow-sm"
            />
            <span>Ruwanara Royal Majestry — Customer Portal</span>
          </Link>
          <div className="flex items-center gap-4 text-sm">
            <NotificationBell />
            <span className="text-[#26332F]/75">{user?.email}</span>
            <button
              type="button"
              onClick={logout}
              className="rounded-xl border border-[#E8E2D6] bg-[#F7F4ED] px-3 py-1 font-medium text-[#26332F] transition hover:border-[#C5A46D] hover:bg-white"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 py-6 sm:px-6 md:grid-cols-4">
        <aside className="rounded-2xl border border-[#E8E2D6] bg-white p-4 shadow-sm">
          <nav className="flex flex-col gap-1">
            {CUSTOMER_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `rounded-xl px-3.5 py-2 text-sm font-medium transition ${
                    isActive
                      ? 'border-l-4 border-[#C5A46D] bg-[#123D35] text-[#F7F4ED]'
                      : 'text-[#26332F]/80 hover:bg-[#F7F4ED] hover:text-[#123D35]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </aside>

        <section className="rounded-2xl border border-[#E8E2D6] bg-white p-6 shadow-sm md:col-span-3">
          <Outlet />
        </section>
      </div>
    </div>
  );
}
