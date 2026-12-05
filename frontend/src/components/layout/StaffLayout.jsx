import { useMemo, useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import {
  BarChart3,
  BedDouble,
  Building2,
  CalendarCheck,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Sparkles,
  Tag,
  Users,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { hasStaffPermission } from '../../routes/RoleGuard';

const STAFF_LINKS = [
  { to: '/staff', label: 'Dashboard Overview', end: true, icon: LayoutDashboard, permission: null },
  { to: '/staff/rooms', label: 'Rooms', icon: BedDouble, permission: 'manageRooms' },
  { to: '/staff/room-bookings', label: 'Room Bookings', icon: CalendarCheck, permission: 'manageBookings' },
  { to: '/staff/payments', label: 'Payments', icon: CreditCard, permission: 'recordPayments' },
  { to: '/staff/halls', label: 'Halls & Packages', icon: Building2, permission: 'manageHalls' },
  { to: '/staff/hall-reservations', label: 'Hall Reservations', icon: Sparkles, permission: 'manageReservations' },
  { to: '/staff/menus', label: 'Menus & Facilities', icon: UtensilsCrossed, permission: 'manageMenus' },
  { to: '/staff/offers', label: 'Offers & Marketing', icon: Tag, permission: 'manageOffers' },
  { to: '/staff/enquiries', label: 'Enquiries & Feedback', icon: MessageSquare, permission: 'manageEnquiries' },
  { to: '/staff/reports', label: 'Business Reports', icon: BarChart3, permission: 'viewReports' },
  { to: '/staff/team', label: 'Staff & Roles', icon: Users, permission: 'manageStaff' },
];

export default function StaffLayout() {
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const visibleLinks = useMemo(
    () => STAFF_LINKS.filter((item) => hasStaffPermission(user, item.permission)),
    [user]
  );

  const staffName = user?.staff
    ? `${user.staff.firstName} ${user.staff.lastName}`.trim()
    : user?.email || 'Staff Member';

  const navContent = (
    <>
      <div className="flex items-center justify-between border-b border-stone-800 px-5 py-4">
        <div>
          <Link to="/" className="block text-base font-bold text-white">
            Ruwanara Royal Majesty
          </Link>
          <p className="mt-0.5 text-xs text-stone-400">Staff &amp; Admin Dashboard</p>
        </div>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="rounded p-1 text-stone-400 hover:bg-stone-800 hover:text-white lg:hidden"
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex flex-1 flex-col gap-1 overflow-y-auto p-3">
        {visibleLinks.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={Boolean(item.end)}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition ${
                  isActive
                    ? 'bg-royal-700 text-white'
                    : 'text-stone-300 hover:bg-stone-800 hover:text-white'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>
    </>
  );

  return (
    <div className="flex min-h-screen bg-stone-100">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-stone-200 bg-stone-900 text-stone-200 lg:flex">
        {navContent}
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-50 flex w-64 flex-col bg-stone-900 text-stone-200 shadow-xl">
            {navContent}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 bg-white px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-md border border-stone-300 p-1.5 text-stone-700 hover:bg-stone-100 lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-sm">
              <span className="rounded-full bg-stone-900 px-2.5 py-0.5 text-xs font-semibold text-white">
                {user?.role?.name || 'STAFF'}
              </span>
              {user?.staff?.position && (
                <span className="hidden text-stone-500 sm:inline">
                  {user.staff.position} · {user.staff.department}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-4 text-sm">
            <div className="text-right">
              <p className="font-medium text-stone-900">{staffName}</p>
              <p className="hidden text-xs text-stone-500 sm:block">{user?.email}</p>
            </div>
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1.5 rounded-md border border-stone-300 px-3 py-1.5 text-stone-700 transition hover:bg-stone-100"
            >
              <LogOut className="h-4 w-4" />
              <span>Logout</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
