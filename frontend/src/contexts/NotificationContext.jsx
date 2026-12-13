import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { notificationService } from '../services/campusService';
import { useAuth } from './AuthContext';

const NotificationContext = createContext(null);

export const NotificationProvider = ({ children }) => {
  const { user, token } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [wsConnected, setWsConnected] = useState(false);
  const [latestToast, setLatestToast] = useState(null);

  const wsRef = useRef(null);
  const reconnectTimerRef = useRef(null);
  const toastTimerRef = useRef(null);

  const syncUnreadCount = useCallback((items) => {
    setUnreadCount(items.filter((n) => !n.is_read).length);
  }, []);

  const fetchNotifications = useCallback(async () => {
    if (!user) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }
    setLoading(true);
    try {
      const data = await notificationService.getNotifications({ limit: 50 });
      const list = Array.isArray(data) ? data : [];
      setNotifications(list);
      syncUnreadCount(list);
    } catch (err) {
      console.error('Failed to fetch notifications:', err);
    } finally {
      setLoading(false);
    }
  }, [user, syncUnreadCount]);

  const dismissToast = useCallback(() => {
    setLatestToast(null);
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
  }, []);

  const showToast = useCallback((notif) => {
    setLatestToast(notif);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setLatestToast(null);
    }, 5000);
  }, []);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  // Realtime WebSocket delivery with automatic reconnect & heartbeat
  useEffect(() => {
    if (!user || !token) {
      setWsConnected(false);
      return undefined;
    }

    let cancelled = false;
    let heartbeatId = null;

    const connectWs = () => {
      if (cancelled) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/api/notifications/ws?token=${encodeURIComponent(token)}`;

      try {
        const ws = new WebSocket(wsUrl);
        wsRef.current = ws;

        ws.onopen = () => {
          if (cancelled) return;
          setWsConnected(true);
          heartbeatId = setInterval(() => {
            if (ws.readyState === WebSocket.OPEN) {
              ws.send('ping');
            }
          }, 25000);
        };

        ws.onmessage = (event) => {
          try {
            const payload = JSON.parse(event.data);
            if (payload.event === 'notification:new' && payload.data) {
              const incoming = payload.data;
              setNotifications((prev) => {
                if (prev.some((n) => n.id === incoming.id)) return prev;
                const updated = [incoming, ...prev];
                syncUnreadCount(updated);
                return updated;
              });
              showToast(incoming);
            } else if (payload.event === 'notification:read' && payload.data?.id) {
              setNotifications((prev) => {
                const updated = prev.map((n) =>
                  n.id === payload.data.id ? { ...n, is_read: true } : n
                );
                syncUnreadCount(updated);
                return updated;
              });
            } else if (payload.event === 'notification:read_all') {
              setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
              setUnreadCount(0);
            } else if (payload.event === 'notification:deleted' && payload.data?.id) {
              setNotifications((prev) => {
                const updated = prev.filter((n) => n.id !== payload.data.id);
                syncUnreadCount(updated);
                return updated;
              });
            } else if (payload.event === 'notification:cleared_read') {
              setNotifications((prev) => {
                const updated = prev.filter((n) => !n.is_read);
                syncUnreadCount(updated);
                return updated;
              });
            }
          } catch (err) {
            console.error('Invalid notification WS payload:', err);
          }
        };

        ws.onclose = () => {
          setWsConnected(false);
          if (heartbeatId) clearInterval(heartbeatId);
          if (!cancelled) {
            reconnectTimerRef.current = setTimeout(connectWs, 5000);
          }
        };

        ws.onerror = () => {
          ws.close();
        };
      } catch (err) {
        console.error('WebSocket setup error:', err);
        setWsConnected(false);
      }
    };

    connectWs();

    return () => {
      cancelled = true;
      if (heartbeatId) clearInterval(heartbeatId);
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [user, token, syncUnreadCount, showToast]);

  // Fallback polling only when WebSocket is disconnected
  useEffect(() => {
    if (!user || wsConnected) return undefined;
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, [user, wsConnected, fetchNotifications]);

  const markRead = async (id) => {
    try {
      await notificationService.markAsRead(id);
      setNotifications((prev) => {
        const updated = prev.map((n) => (n.id === id ? { ...n, is_read: true } : n));
        syncUnreadCount(updated);
        return updated;
      });
    } catch (e) {
      console.error(e);
    }
  };

  const markAllRead = async () => {
    try {
      await notificationService.markAllAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      setUnreadCount(0);
    } catch (e) {
      console.error(e);
    }
  };

  const deleteNotification = async (id) => {
    try {
      await notificationService.deleteNotification(id);
      setNotifications((prev) => {
        const updated = prev.filter((n) => n.id !== id);
        syncUnreadCount(updated);
        return updated;
      });
    } catch (e) {
      console.error(e);
    }
  };

  const clearRead = async () => {
    try {
      await notificationService.clearRead();
      setNotifications((prev) => {
        const updated = prev.filter((n) => !n.is_read);
        syncUnreadCount(updated);
        return updated;
      });
    } catch (e) {
      console.error(e);
    }
  };

  const createNotification = async (payload) => {
    const result = await notificationService.createNotification(payload);
    await fetchNotifications();
    return result;
  };

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        loading,
        wsConnected,
        latestToast,
        dismissToast,
        fetchNotifications,
        createNotification,
        markRead,
        markAllRead,
        deleteNotification,
        clearRead,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
};
