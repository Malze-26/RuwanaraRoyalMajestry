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
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-4">
        <Link to="/" className="flex items-center gap-2.5">
          <img
            src="/assets/logo.png"
            alt="Ruwanara Royal Majestry logo"
            className="h-10 w-10 shrink-0 rounded-full object-cover ring-2 ring-[#C5A46D]/60"
          />
          <div>
            <span className="block text-sm font-bold leading-tight text-[#F7F4ED]">
              Ruwanara Royal Majestry
            </span>
            <p className="mt-0.5 text-[11px] text-[#C5A46D]">Staff &amp; Admin Dashboard</p>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="rounded p-1 text-[#F7F4ED]/70 hover:bg-[#0E2F29] hover:text-white lg:hidden"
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
                `flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition ${
                  isActive
                    ? 'bg-[#C5A46D] font-semibold text-[#123D35] shadow-sm'
                    : 'text-[#F7F4ED]/80 hover:bg-[#0E2F29] hover:text-white'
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
    <div className="flex min-h-screen bg-[#F7F4ED] text-[#26332F]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-[#0E2F29] bg-[#123D35] text-[#F7F4ED] lg:flex">
        {navContent}
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#0E2F29]/60"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-50 flex w-64 flex-col bg-[#123D35] text-[#F7F4ED] shadow-xl">
            {navContent}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E8E2D6] bg-white px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg border border-[#E8E2D6] p-1.5 text-[#123D35] hover:bg-[#F7F4ED] lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-sm">
              <span className="rounded-full border border-[#C5A46D]/60 bg-[#123D35] px-2.5 py-0.5 text-xs font-semibold text-[#F7F4ED]">
                {user?.role?.name || 'STAFF'}
              </span>
              {user?.staff?.position && (
                <span className="hidden text-[#26332F]/70 sm:inline">
                  {user.staff.position} · {user.staff.department}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-4 text-sm">
            <div className="text-right">
              <p className="font-semibold text-[#123D35]">{staffName}</p>
              <p className="hidden text-xs text-[#26332F]/65 sm:block">{user?.email}</p>
            </div>
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E8E2D6] bg-[#F7F4ED] px-3 py-1.5 font-medium text-[#26332F] transition hover:border-[#C5A46D] hover:bg-white"
            >
              <LogOut className="h-4 w-4 text-[#123D35]" />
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
