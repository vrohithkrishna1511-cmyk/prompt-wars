import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  FilePlus2,
  PackageCheck,
  Search,
  Sparkles,
  FolderKanban,
  Bell,
  MessageSquare,
  UserCircle,
  Settings,
  ShieldAlert,
  Bot,
  KeyRound,
  LogOut,
  Menu,
  X,
  Sun,
  Moon,
} from 'lucide-react';
import { BrandLogo } from '../ui/Primitives';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { apiRequest } from '../../lib/api';
import { getSocket } from '../../lib/socket';
import { useToast } from '../../context/ToastContext';

export function DashboardLayout({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { addToast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    apiRequest<{ unreadCount: number }>('/api/notifications')
      .then((res) => setUnreadCount(res.unreadCount || 0))
      .catch(() => {});

    const socket = getSocket();
    const onNotif = (n: { title: string; message: string }) => {
      setUnreadCount((c) => c + 1);
      addToast({ title: n.title, description: n.message, variant: 'info' });
    };
    socket.on('notification:new', onNotif);
    return () => {
      socket.off('notification:new', onNotif);
    };
  }, [addToast]);

  const navItems = [
    { label: 'Overview', to: '/dashboard', icon: LayoutDashboard },
    { label: 'Report Lost', to: '/dashboard/report-lost', icon: FilePlus2 },
    { label: 'Report Found', to: '/dashboard/report-found', icon: PackageCheck },
    { label: 'Browse Items', to: '/dashboard/browse', icon: Search },
    { label: 'AI Matches', to: '/dashboard/matches', icon: Sparkles },
    { label: 'Verification', to: '/dashboard/verification', icon: KeyRound },
    { label: 'Agent Center', to: '/dashboard/agents', icon: Bot },
    { label: 'My Reports', to: '/dashboard/my-reports', icon: FolderKanban },
    { label: 'Notifications', to: '/dashboard/notifications', icon: Bell, badge: unreadCount },
    { label: 'Messages', to: '/dashboard/messages', icon: MessageSquare },
    { label: 'Profile', to: '/dashboard/profile', icon: UserCircle },
    { label: 'Settings', to: '/dashboard/settings', icon: Settings },
  ];

  if (user?.role === 'admin') {
    navItems.push({ label: 'Admin Console', to: '/dashboard/admin', icon: ShieldAlert });
  }

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="px-5 h-20 flex items-center justify-between border-b border-[#E8DCCB] dark:border-[#3A322B]">
        <Link to="/" onClick={() => setSidebarOpen(false)}>
          <BrandLogo size="sm" />
        </Link>
        <button
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-[#77716B] hover:text-[#202020]"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = location.pathname === item.to;
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setSidebarOpen(false)}
              className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                active
                  ? 'bg-[#FF6B35] text-white border-2 border-[#202020] shadow-brutalSm'
                  : 'text-[#77716B] dark:text-[#B8AEA4] hover:text-[#202020] dark:hover:text-[#FFF4E5] hover:bg-[#FFF4E5] dark:hover:bg-[#35271E]'
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon className="w-4 h-4" />
                {item.label}
              </span>
              {item.badge ? (
                <span
                  className={`px-2 py-0.5 text-[10px] font-bold rounded-full border border-[#202020] ${
                    active ? 'bg-[#C7F464] text-[#202020]' : 'bg-[#F0445E] text-white'
                  }`}
                >
                  {item.badge}
                </span>
              ) : null}
            </Link>
          );
        })}
      </div>

      <div className="p-3 border-t border-[#E8DCCB] dark:border-[#3A322B] space-y-2">
        <div className="px-3.5 py-2.5 rounded-xl bg-[#FFF4E5] dark:bg-[#181512] border border-[#E8DCCB] dark:border-[#3A322B]">
          <p className="text-xs font-bold text-[#202020] dark:text-[#FFF4E5] truncate">{user?.name}</p>
          <div className="flex items-center justify-between mt-1">
            <span className="text-[11px] text-[#77716B] dark:text-[#B8AEA4] truncate">{user?.email}</span>
            <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-[#C7F464] text-[#202020] border border-[#202020]">
              {user?.role}
            </span>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-sm font-bold text-[#F0445E] hover:bg-[#F0445E]/10 transition-colors"
        >
          <LogOut className="w-4 h-4" /> Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#FFF4E5] dark:bg-[#181512]">
      {/* Desktop Clean White Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r-2 border-[#E8DCCB] dark:border-[#3A322B] bg-white dark:bg-[#221E1A] sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#202020]/50 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-white dark:bg-[#221E1A] h-full shadow-2xl z-10 border-r-2 border-[#202020]">
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-20 px-4 sm:px-6 border-b border-[#E8DCCB] dark:border-[#3A322B] bg-[#FFF4E5]/90 dark:bg-[#181512]/90 backdrop-blur-md flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl bg-white border-2 border-[#202020]"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5 text-[#202020]" />
            </button>
            <div className="min-w-0">
              <h1 className="font-display font-bold text-xl sm:text-2xl text-[#202020] dark:text-[#FFF4E5] truncate">
                {title}
              </h1>
              {subtitle && (
                <p className="text-xs text-[#77716B] dark:text-[#B8AEA4] truncate hidden sm:block">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {actions}
            <button
              onClick={toggleTheme}
              className="p-2.5 rounded-full bg-white dark:bg-[#221E1A] border border-[#E8DCCB] dark:border-[#3A322B] hover:border-[#202020] transition-colors"
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-[#FF6B35]" />
              ) : (
                <Moon className="w-4 h-4 text-[#202020]" />
              )}
            </button>
            <Link
              to="/dashboard/notifications"
              className="relative p-2.5 rounded-full bg-white dark:bg-[#221E1A] border border-[#E8DCCB] dark:border-[#3A322B] hover:border-[#202020] transition-colors"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4 text-[#202020] dark:text-[#FFF4E5]" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#F0445E] text-[10px] font-bold text-white flex items-center justify-center border border-[#202020]">
                  {unreadCount}
                </span>
              )}
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
