import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import api from '../services/api';
import { ACTIVE_STATUSES } from '../utils/constants';

// Holds the signed-in user's profile, bookings and notifications,
// and keeps them fresh when the backend reports a change.
export const AppContext = createContext(null);

export const AppProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!user) return;
    try {
      const [b, n] = await Promise.all([api.getBookings(), api.getNotifications()]);
      setBookings(b || []);
      setNotifications(n || []);
    } catch (e) {
      console.warn('Refresh failed:', e.message);
    }
  }, [user]);

  useEffect(() => {
    if (!user) {
      setBookings([]);
      setNotifications([]);
      return undefined;
    }
    setLoading(true);
    refresh().finally(() => setLoading(false));
    return api.subscribe(refresh);
  }, [user, refresh]);

  const value = useMemo(
    () => ({
      user,
      setUser,
      bookings,
      notifications,
      loading,
      refresh,
      unreadCount: notifications.filter((n) => !n.is_read).length,
      activeBooking: bookings.find((b) => ACTIVE_STATUSES.includes(b.status)) || null,
    }),
    [user, bookings, notifications, loading, refresh]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export const useApp = () => useContext(AppContext);
