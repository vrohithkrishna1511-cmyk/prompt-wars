import React, { useState } from 'react';
import { Save, Sun, Moon, UserCircle } from 'lucide-react';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { GlassCard } from '../components/ui/Primitives';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { apiRequest } from '../lib/api';
import type { User } from '../types';

export function ProfilePage() {
  const { user, setUser } = useAuth();
  const { addToast } = useToast();
  const [name, setName] = useState(user?.name || '');
  const [department, setDepartment] = useState(user?.department || '');
  const [campusId, setCampusId] = useState(user?.campusId || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await apiRequest<{ user: User }>('/api/auth/profile', {
        method: 'PATCH',
        body: JSON.stringify({ name, department, campusId, phone, bio }),
      });
      setUser(res.user);
      addToast({ title: 'Profile updated', variant: 'success' });
    } catch (err: any) {
      addToast({ title: 'Update failed', description: err.message, variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout title="My Profile" subtitle="Manage your identity, campus credentials, and contact safety">
      <div className="max-w-2xl">
        <GlassCard className="p-6 sm:p-8 space-y-6 border-2 border-[#202020] shadow-brutalSm">
          <div className="flex items-center gap-4 pb-5 border-b border-[#E8DCCB] dark:border-[#3A322B]">
            <div className="w-16 h-16 rounded-2xl bg-[#FF6B35] border-2 border-[#202020] flex items-center justify-center text-white shadow-brutalSm">
              <UserCircle className="w-9 h-9" />
            </div>
            <div>
              <h2 className="font-display font-bold text-2xl text-[#202020] dark:text-[#FFF4E5]">{user?.name}</h2>
              <p className="text-xs text-[#77716B]">{user?.email}</p>
              <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-[#C7F464] text-[#202020] border border-[#202020]">
                Role: {user?.role}
              </span>
            </div>
          </div>

          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold mb-1.5">Full Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF4E5] dark:bg-[#181512] border border-[#E8DCCB] dark:border-[#3A322B] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1.5">Department</label>
                <input
                  type="text"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF4E5] dark:bg-[#181512] border border-[#E8DCCB] dark:border-[#3A322B] text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold mb-1.5">Campus / Member ID</label>
                <input
                  type="text"
                  value={campusId}
                  onChange={(e) => setCampusId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF4E5] dark:bg-[#181512] border border-[#E8DCCB] dark:border-[#3A322B] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1.5">Private Phone (Never Public)</label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF4E5] dark:bg-[#181512] border border-[#E8DCCB] dark:border-[#3A322B] text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1.5">Bio</label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF4E5] dark:bg-[#181512] border border-[#E8DCCB] dark:border-[#3A322B] text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="btn-sunset px-5 py-2.5 rounded-xl text-sm font-bold inline-flex items-center gap-2"
            >
              <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Profile'}
            </button>
          </form>
        </GlassCard>
      </div>
    </DashboardLayout>
  );
}

export function SettingsPage() {
  const { user, setUser } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { addToast } = useToast();

  const [emailAlerts, setEmailAlerts] = useState(
    user?.notificationPreferences?.emailAlerts ?? true
  );
  const [inAppAlerts, setInAppAlerts] = useState(
    user?.notificationPreferences?.inAppAlerts ?? true
  );
  const [threshold, setThreshold] = useState(
    user?.notificationPreferences?.matchThreshold ?? 50
  );
  const [saving, setSaving] = useState(false);

  const savePrefs = async () => {
    setSaving(true);
    try {
      const res = await apiRequest<{ user: User }>('/api/auth/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          notificationPreferences: { emailAlerts, inAppAlerts, matchThreshold: threshold },
        }),
      });
      setUser(res.user);
      addToast({ title: 'Preferences saved', variant: 'success' });
    } catch (err: any) {
      addToast({ title: 'Save failed', description: err.message, variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout title="Settings" subtitle="Configure Sunset Editorial theme and AI notification thresholds">
      <div className="max-w-2xl space-y-6">
        <GlassCard className="p-6 flex items-center justify-between">
          <div>
            <h3 className="font-display font-bold text-base">Editorial Theme Mode</h3>
            <p className="text-xs text-[#77716B] mt-0.5">
              Switch between Sunset Cream (#FFF4E5) and Warm Espresso Editorial mode.
            </p>
          </div>
          <button
            onClick={toggleTheme}
            className="btn-outline-ink px-4 py-2 rounded-full text-xs font-bold inline-flex items-center gap-2"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="w-4 h-4 text-[#FF6B35]" /> Switch to Sunset Cream
              </>
            ) : (
              <>
                <Moon className="w-4 h-4 text-[#3155D9]" /> Switch to Espresso Dark
              </>
            )}
          </button>
        </GlassCard>

        <GlassCard className="p-6 space-y-5">
          <h3 className="font-display font-bold text-base">AI Match Alert Preferences</h3>
          <label className="flex items-center justify-between text-sm font-medium cursor-pointer">
            <span>Real-time In-App Socket.IO Match Alerts</span>
            <input
              type="checkbox"
              checked={inAppAlerts}
              onChange={(e) => setInAppAlerts(e.target.checked)}
              className="accent-[#FF6B35] w-4 h-4"
            />
          </label>
          <label className="flex items-center justify-between text-sm font-medium cursor-pointer">
            <span>Email Digest Notifications</span>
            <input
              type="checkbox"
              checked={emailAlerts}
              onChange={(e) => setEmailAlerts(e.target.checked)}
              className="accent-[#3155D9] w-4 h-4"
            />
          </label>
          <div>
            <div className="flex justify-between text-xs font-bold mb-1.5">
              <span>Minimum Confidence Threshold for Alerts</span>
              <strong className="font-mono text-[#FF6B35]">{threshold}%</strong>
            </div>
            <input
              type="range"
              min={25}
              max={90}
              value={threshold}
              onChange={(e) => setThreshold(Number(e.target.value))}
              className="w-full accent-[#FF6B35]"
            />
          </div>
          <button
            onClick={savePrefs}
            disabled={saving}
            className="btn-sunset px-5 py-2.5 rounded-xl text-sm font-bold"
          >
            {saving ? 'Saving...' : 'Save Preferences'}
          </button>
        </GlassCard>
      </div>
    </DashboardLayout>
  );
}
