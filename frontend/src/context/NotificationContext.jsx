import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { notificationApi } from '../api/notificationApi';

const NotificationContext = createContext({ unreadCount: 0, refreshUnread: () => {}, setUnreadCount: () => {} });

/** Polls the unread counter every 30s for logged-in customers. Mounted in App.jsx inside AuthProvider. */
export function NotificationProvider({ children }) {
  const { isAuthenticated, user } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);
  const enabled = isAuthenticated && user?.role?.name === 'CUSTOMER';

  const refreshUnread = useCallback(async () => {
    if (!enabled) return;
    try { setUnreadCount(await notificationApi.unreadCount()); } catch { /* ignore transient errors */ }
  }, [enabled]);

  useEffect(() => {
    if (!enabled) { setUnreadCount(0); return undefined; }
    refreshUnread();
    const t = setInterval(refreshUnread, 30000);
    return () => clearInterval(t);
  }, [enabled, refreshUnread]);

  const value = useMemo(() => ({ unreadCount, setUnreadCount, refreshUnread }), [unreadCount, refreshUnread]);
  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}

export const useNotifications = () => useContext(NotificationContext);
