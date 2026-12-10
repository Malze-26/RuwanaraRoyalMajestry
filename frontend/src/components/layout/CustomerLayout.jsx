import { Link, NavLink, Outlet } from 'react-router-dom';
import { ArrowLeft, Home } from 'lucide-react';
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
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5 font-bold text-[#123D35]">
            <img
              src="/assets/logo.png"
              alt="Ruwanara Royal Majestry logo"
              className="h-9 w-9 rounded-full object-cover shadow-sm"
            />
            <span>Ruwanara Royal Majestry — Customer Portal</span>
          </Link>
          <div className="flex items-center gap-3 text-sm sm:gap-4">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#123D35] px-3.5 py-1.5 font-semibold text-[#F7F4ED] shadow-sm transition hover:bg-[#0E2F29]"
            >
              <ArrowLeft className="h-4 w-4 text-[#C5A46D]" aria-hidden="true" />
              <span>Back to Hotel Website</span>
            </Link>
            <NotificationBell />
            <span className="hidden text-[#26332F]/75 md:inline">{user?.email}</span>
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
          <div className="mt-4 border-t border-[#E8E2D6] pt-4">
            <Link
              to="/"
              className="flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium text-[#123D35] transition hover:bg-[#F7F4ED]"
            >
              <Home className="h-4 w-4 text-[#C5A46D]" aria-hidden="true" />
              Hotel Home Page
            </Link>
          </div>
        </aside>

        <section className="rounded-2xl border border-[#E8E2D6] bg-white p-6 shadow-sm md:col-span-3">
          <Outlet />
        </section>
      </div>
    </div>
  );
}
