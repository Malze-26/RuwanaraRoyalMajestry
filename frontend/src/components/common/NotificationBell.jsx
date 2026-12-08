import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell } from 'lucide-react';
import { notificationApi } from '../../api/notificationApi';
import { useNotifications } from '../../context/NotificationContext';
import { timeAgo } from '../../utils/offerFormat';

export default function NotificationBell() {
  const { unreadCount, setUnreadCount, refreshUnread } = useNotifications();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const ref = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const close = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const toggle = async () => {
    const next = !open;
    setOpen(next);
    if (next) {
      try { setItems((await notificationApi.list({ limit: 6 })).items); } catch { setItems([]); }
    }
  };

  const openItem = async () => {
    setOpen(false);
    navigate('/customer/notifications');
  };

  const readAll = async () => {
    await notificationApi.markAllRead();
    setItems((s) => s.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
    refreshUnread();
  };

  return (
    <div className="relative" ref={ref}>
      <button type="button" onClick={toggle} aria-label="Notifications" className="relative rounded-full p-2 text-stone-600 hover:bg-stone-100">
        <Bell size={20} />
        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 min-w-[18px] rounded-full bg-royal-700 px-1 text-center text-[11px] font-bold text-white">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-80 overflow-hidden rounded-lg border border-stone-200 bg-white shadow-xl">
          <div className="flex items-center justify-between border-b border-stone-200 px-4 py-3">
            <span className="text-sm font-semibold text-stone-900">Notifications</span>
            {unreadCount > 0 && <button type="button" onClick={readAll} className="text-xs font-medium text-royal-700 hover:underline">Mark all read</button>}
          </div>
          <ul className="max-h-80 divide-y divide-stone-100 overflow-y-auto">
            {items.length === 0 && <li className="px-4 py-6 text-center text-sm text-stone-500">You&apos;re all caught up.</li>}
            {items.map((n) => (
              <li key={n.id}>
                <button type="button" onClick={openItem} className={`w-full px-4 py-3 text-left hover:bg-stone-50 ${n.isRead ? '' : 'bg-royal-50'}`}>
                  <p className="text-sm font-semibold text-stone-900">{n.title}</p>
                  <p className="line-clamp-2 text-xs text-stone-600">{n.message}</p>
                  <p className="mt-1 text-[11px] text-stone-400">{timeAgo(n.createdAt)}</p>
                </button>
              </li>
            ))}
          </ul>
          <Link to="/customer/notifications" onClick={() => setOpen(false)} className="block border-t border-stone-200 px-4 py-3 text-center text-sm font-medium text-royal-700 hover:bg-stone-50">
            View all
          </Link>
        </div>
      )}
    </div>
  );
}
