import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck, ExternalLink } from 'lucide-react';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { EmptyState, GlassCard, SkeletonCard } from '../components/ui/Primitives';
import { apiRequest } from '../lib/api';
import { getSocket } from '../lib/socket';
import { formatRelativeTime } from '../lib/utils';
import type { AppNotification } from '../types';
import { useToast } from '../context/ToastContext';

export function NotificationsPage() {
  const { addToast } = useToast();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);

  const loadNotifications = async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ notifications: AppNotification[] }>('/api/notifications');
      setNotifications(res.notifications || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
    const socket = getSocket();
    const onNew = (n: AppNotification) => {
      setNotifications((prev) => [n, ...prev]);
    };
    socket.on('notification:new', onNew);
    return () => {
      socket.off('notification:new', onNew);
    };
  }, []);

  const markRead = async (id: string) => {
    await apiRequest(`/api/notifications/${id}/read`, { method: 'PATCH' });
    setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
  };

  const markAllRead = async () => {
    await apiRequest('/api/notifications/read-all', { method: 'POST' });
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    addToast({ title: 'All notifications marked read', variant: 'info' });
  };

  return (
    <DashboardLayout
      title="Notifications"
      subtitle="Real-time match alerts, ownership verification updates, and recovery coordination status"
      actions={
        <button
          onClick={markAllRead}
          className="btn-outline-ink px-4 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5"
        >
          <CheckCheck className="w-3.5 h-3.5 text-[#3155D9]" /> Mark All Read
        </button>
      }
    >
      {loading ? (
        <SkeletonCard />
      ) : notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="You're all caught up"
          description="Matchmaking and Verification updates will appear here in real time."
        />
      ) : (
        <div className="max-w-3xl space-y-3">
          {notifications.map((n) => (
            <GlassCard
              key={n._id}
              className={`p-4 flex items-start justify-between gap-4 ${
                !n.isRead ? 'border-2 border-[#202020] bg-[#FFD6C2]/50 dark:bg-[#35271E]' : ''
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  {!n.isRead && <span className="w-2.5 h-2.5 rounded-full bg-[#FF6B35] border border-[#202020]" />}
                  <h3 className="text-sm font-bold text-[#202020] dark:text-[#FFF4E5]">{n.title}</h3>
                  <span className="text-[10px] font-mono text-[#77716B]">
                    {formatRelativeTime(n.createdAt)}
                  </span>
                </div>
                <p className="text-xs text-[#77716B] dark:text-[#B8AEA4]">{n.message}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {!n.isRead && (
                  <button
                    onClick={() => markRead(n._id)}
                    className="text-[11px] font-bold text-[#77716B] hover:text-[#202020] px-2 py-1"
                  >
                    Mark read
                  </button>
                )}
                <Link
                  to={n.link || '/dashboard'}
                  onClick={() => !n.isRead && markRead(n._id)}
                  className="px-3.5 py-1.5 rounded-full bg-[#3155D9] text-white text-xs font-bold inline-flex items-center gap-1"
                >
                  Open <ExternalLink className="w-3 h-3" />
                </Link>
              </div>
            </GlassCard>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
