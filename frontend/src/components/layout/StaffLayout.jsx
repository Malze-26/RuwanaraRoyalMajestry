import { Link, NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';

const STAFF_LINKS = [
  { to: '/staff', label: 'Dashboard Overview', end: true },
  { to: '/staff/rooms', label: 'Rooms (M3)' },
  { to: '/staff/room-bookings', label: 'Room Bookings (M4)' },
  { to: '/staff/payments', label: 'Payments (M4)' },
  { to: '/staff/halls', label: 'Halls & Packages (M5)' },
  { to: '/staff/hall-reservations', label: 'Hall Reservations (M5)' },
  { to: '/staff/menus', label: 'Menus & Facilities (M6)' },
  { to: '/staff/offers', label: 'Offers & Marketing (M8)' },
  { to: '/staff/enquiries', label: 'Enquiries & Feedback (M2)' },
  { to: '/staff/reports', label: 'Business Reports (M7)' },
  { to: '/staff/team', label: 'Staff & Roles (M7/Admin)' },
];

export default function StaffLayout() {
  const { user, logout } = useAuth();

  return (
    <div className="flex min-h-screen bg-stone-100">
      <aside className="w-64 shrink-0 border-r border-stone-200 bg-stone-900 text-stone-200">
        <div className="border-b border-stone-800 px-5 py-4">
          <Link to="/" className="block text-base font-bold text-white">
            Ruwanara Royal Majesty
          </Link>
          <p className="mt-0.5 text-xs text-stone-400">Staff &amp; Admin Dashboard</p>
        </div>

        <nav className="flex flex-col gap-1 p-3">
          {STAFF_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={Boolean(item.end)}
              className={({ isActive }) =>
                `rounded-md px-3 py-2 text-sm font-medium transition ${
                  isActive
                    ? 'bg-royal-700 text-white'
                    : 'text-stone-300 hover:bg-stone-800 hover:text-white'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="flex flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-stone-200 bg-white px-6 py-3">
          <span className="text-sm font-medium text-stone-600">
            Role: <strong className="text-stone-900">{user?.role?.name || 'STAFF'}</strong>
          </span>
          <div className="flex items-center gap-4 text-sm">
            <span className="text-stone-600">{user?.email}</span>
            <button
              type="button"
              onClick={logout}
              className="rounded border border-stone-300 px-3 py-1 text-stone-700 hover:bg-stone-100"
            >
              Logout
            </button>
          </div>
        </header>

        <main className="flex-1 p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
