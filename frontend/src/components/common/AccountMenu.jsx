import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BedDouble,
  Bell,
  Building2,
  ChevronDown,
  KeyRound,
  LayoutDashboard,
  LogIn,
  LogOut,
  MessageSquare,
  User,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';

function getDisplayInfo(user) {
  const first = user?.customer?.firstName || user?.staff?.firstName || '';
  const last = user?.customer?.lastName || user?.staff?.lastName || '';
  const fullName = `${first} ${last}`.trim() || user?.email || 'Account';
  const shortName = first || (user?.email ? user.email.split('@')[0] : 'Account');

  return { fullName, shortName };
}

export default function AccountMenu({ onAction }) {
  const { isAuthenticated, user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);
  const navigate = useNavigate();

  const roleName = user?.role?.name;
  const { fullName, shortName } = getDisplayInfo(user);

  useEffect(() => {
    function handleOutsideClick(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    function handleEscape(e) {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  function closeAll() {
    setOpen(false);
    if (onAction) onAction();
  }

  function handleLogout() {
    closeAll();
    logout();
    navigate('/');
  }

  const itemClass =
    'flex items-center gap-2.5 px-4 py-2 text-sm text-hotel-charcoal transition hover:bg-hotel-ivory hover:text-hotel-emerald';

  return (
    <div className="relative" ref={menuRef}>
      {isAuthenticated ? (
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          aria-haspopup="menu"
          className="flex items-center gap-2 rounded-full border border-stone-300 bg-white py-1 pl-1.5 pr-3 text-sm font-medium text-royal-900 shadow-sm transition hover:border-royal-700 hover:bg-stone-50"
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-royal-700 text-white">
            <User className="h-4 w-4" />
          </span>
          <span className="max-w-[120px] truncate">{shortName}</span>
          <ChevronDown className={`h-4 w-4 shrink-0 text-stone-500 transition ${open ? 'rotate-180' : ''}`} />
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-label="Customer account menu"
          aria-expanded={open}
          aria-haspopup="menu"
          title="Account & Customer Portal"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-stone-300 bg-white text-royal-700 shadow-sm transition hover:border-royal-700 hover:bg-stone-50"
        >
          <User className="h-4 w-4" />
        </button>
      )}

      {open && (
        <div
          role="menu"
          className="absolute right-0 z-50 mt-2 w-64 overflow-hidden rounded-xl border border-hotel-beige bg-white shadow-xl"
        >
          {isAuthenticated ? (
            <>
              <div className="border-b border-hotel-beige bg-hotel-ivory/60 px-4 py-3">
                <p className="truncate text-sm font-semibold text-hotel-emerald">{fullName}</p>
                <p className="truncate text-xs text-stone-500">{user?.email}</p>
                <span className="mt-1.5 inline-block rounded-full bg-hotel-emerald/10 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-hotel-emerald">
                  {roleName || 'Account'}
                </span>
              </div>

              <div className="py-1.5">
                {roleName === 'CUSTOMER' ? (
                  <>
                    <Link to="/customer/dashboard" onClick={closeAll} className={itemClass} role="menuitem">
                      <LayoutDashboard className="h-4 w-4 text-hotel-emerald" />
                      <span>Account Dashboard</span>
                    </Link>
                    <Link to="/customer/profile" onClick={closeAll} className={itemClass} role="menuitem">
                      <UserCheck className="h-4 w-4 text-hotel-emerald" />
                      <span>My Profile</span>
                    </Link>
                    <Link to="/customer/room-bookings" onClick={closeAll} className={itemClass} role="menuitem">
                      <BedDouble className="h-4 w-4 text-hotel-emerald" />
                      <span>Room Bookings</span>
                    </Link>
                    <Link to="/customer/hall-reservations" onClick={closeAll} className={itemClass} role="menuitem">
                      <Building2 className="h-4 w-4 text-hotel-emerald" />
                      <span>Hall Reservations</span>
                    </Link>
                    <Link to="/customer/notifications" onClick={closeAll} className={itemClass} role="menuitem">
                      <Bell className="h-4 w-4 text-hotel-emerald" />
                      <span>Notifications</span>
                    </Link>
                    <Link to="/customer/feedback" onClick={closeAll} className={itemClass} role="menuitem">
                      <MessageSquare className="h-4 w-4 text-hotel-emerald" />
                      <span>Feedback &amp; Enquiries</span>
                    </Link>
                  </>
                ) : (
                  <Link to="/staff" onClick={closeAll} className={itemClass} role="menuitem">
                    <LayoutDashboard className="h-4 w-4 text-hotel-emerald" />
                    <span>Staff Dashboard</span>
                  </Link>
                )}
              </div>

              <div className="border-t border-hotel-beige py-1.5">
                <button
                  type="button"
                  onClick={handleLogout}
                  role="menuitem"
                  className="flex w-full items-center gap-2.5 px-4 py-2 text-left text-sm font-medium text-rose-700 transition hover:bg-rose-50"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Logout</span>
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="border-b border-hotel-beige bg-hotel-ivory/60 px-4 py-3">
                <p className="text-sm font-semibold text-hotel-emerald">Customer Portal</p>
                <p className="text-xs text-stone-500">Sign in to manage your stays &amp; profile</p>
              </div>
              <div className="py-1.5">
                <Link to="/login" onClick={closeAll} className={itemClass} role="menuitem">
                  <LogIn className="h-4 w-4 text-hotel-emerald" />
                  <span>Sign In</span>
                </Link>
                <Link to="/register" onClick={closeAll} className={itemClass} role="menuitem">
                  <UserPlus className="h-4 w-4 text-hotel-emerald" />
                  <span>Create Account</span>
                </Link>
                <Link to="/customer/dashboard" onClick={closeAll} className={itemClass} role="menuitem">
                  <LayoutDashboard className="h-4 w-4 text-hotel-emerald" />
                  <span>Account Dashboard</span>
                </Link>
                <Link to="/forgot-password" onClick={closeAll} className={itemClass} role="menuitem">
                  <KeyRound className="h-4 w-4 text-hotel-emerald" />
                  <span>Forgot Password</span>
                </Link>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
