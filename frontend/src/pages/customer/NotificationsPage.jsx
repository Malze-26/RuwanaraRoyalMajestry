import { useCallback, useEffect, useState } from 'react';
import { notificationApi } from '../../api/notificationApi';
import { useNotifications } from '../../context/NotificationContext';
import { timeAgo } from '../../utils/offerFormat';

const LABEL = {
  BOOKING_REQUEST: 'Booking', BOOKING_CONFIRMED: 'Booking', BOOKING_REJECTED: 'Booking', BOOKING_CANCELLED: 'Booking', BOOKING_UPDATED: 'Booking',
  HALL_RESERVATION: 'Event', PAYMENT: 'Payment', PROMOTION: 'Offer', ENQUIRY: 'Enquiry', SYSTEM: 'System',
};

export default function NotificationsPage() {
  const { refreshUnread } = useNotifications();
  const [data, setData] = useState({ items: [], pages: 1, unread: 0 });
  const [page, setPage] = useState(1);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try { setData(await notificationApi.list({ page, unread: unreadOnly })); } finally { setLoading(false); }
    refreshUnread();
  }, [page, unreadOnly, refreshUnread]);
  useEffect(() => { load(); }, [load]);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold text-stone-900">Notifications {data.unread > 0 && <span className="ml-2 rounded-full bg-royal-100 px-2 py-0.5 text-xs text-royal-800">{data.unread} new</span>}</h1>
        <div className="flex gap-2 text-sm">
          <button type="button" className="rounded border border-stone-300 px-3 py-1.5 hover:bg-stone-100" onClick={() => { setPage(1); setUnreadOnly((v) => !v); }}>{unreadOnly ? 'Show all' : 'Unread only'}</button>
          <button type="button" className="rounded bg-royal-700 px-3 py-1.5 text-white hover:bg-royal-800" onClick={async () => { await notificationApi.markAllRead(); load(); }}>Mark all read</button>
        </div>
      </div>

      <ul className="mt-5 divide-y divide-stone-100 rounded-lg border border-stone-200">
        {loading && <li className="p-6 text-sm text-stone-500">Loading...</li>}
        {!loading && data.items.length === 0 && <li className="p-6 text-center text-sm text-stone-500">No notifications.</li>}
        {data.items.map((n) => (
          <li key={n.id} className={`flex items-start gap-3 p-4 ${n.isRead ? '' : 'bg-royal-50'}`}>
            <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${n.isRead ? 'bg-stone-300' : 'bg-royal-600'}`} />
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className="rounded bg-stone-100 px-2 py-0.5 text-[11px] font-semibold text-stone-700">{LABEL[n.type] || 'System'}</span>
                <span className="text-sm font-semibold text-stone-900">{n.title}</span>
              </div>
              <p className="mt-1 text-sm text-stone-600">{n.message}</p>
              <p className="mt-1 text-xs text-stone-400">{timeAgo(n.createdAt)}</p>
            </div>
            <div className="flex flex-col items-end gap-1 text-xs">
              {!n.isRead && <button type="button" className="text-royal-700 hover:underline" onClick={async () => { await notificationApi.markRead(n.id); load(); }}>Mark read</button>}
              <button type="button" className="text-stone-400 hover:text-red-700" onClick={async () => { await notificationApi.remove(n.id); load(); }}>Delete</button>
            </div>
          </li>
        ))}
      </ul>

      {data.pages > 1 && (
        <div className="mt-4 flex items-center justify-center gap-3 text-sm">
          <button type="button" className="rounded border border-stone-300 px-3 py-1 disabled:opacity-40" disabled={page <= 1} onClick={() => setPage(page - 1)}>Prev</button>
          <span>{page} / {data.pages}</span>
          <button type="button" className="rounded border border-stone-300 px-3 py-1 disabled:opacity-40" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next</button>
        </div>
      )}
    </div>
  );
}
