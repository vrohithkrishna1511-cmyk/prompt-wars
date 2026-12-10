import { useEffect, useState } from 'react';
import {
  AlertOctagon,
  CheckCircle2,
  Flag,
  Users,
  XCircle,
} from 'lucide-react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { AnimatedCounter, GlassCard, SkeletonCard } from '../components/ui/Primitives';
import { apiRequest } from '../lib/api';
import type { ItemReport, RecoveryCase, User, VerificationSession } from '../types';
import { useToast } from '../context/ToastContext';

export function AdminDashboardPage() {
  const { addToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'reports' | 'verifications' | 'cases' | 'users'>('reports');
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalLost: 0,
    totalFound: 0,
    pendingMatches: 0,
    pendingVerification: 0,
    recoveredItems: 0,
    flaggedReports: 0,
  });
  const [lost, setLost] = useState<ItemReport[]>([]);
  const [found, setFound] = useState<ItemReport[]>([]);
  const [verifications, setVerifications] = useState<VerificationSession[]>([]);
  const [cases, setCases] = useState<RecoveryCase[]>([]);
  const [users, setUsers] = useState<User[]>([]);

  const loadAdminData = async () => {
    setLoading(true);
    try {
      const [ov, rep, usr] = await Promise.all([
        apiRequest<{ stats: typeof stats }>('/api/admin/overview'),
        apiRequest<{
          lost: ItemReport[];
          found: ItemReport[];
          verifications: VerificationSession[];
          cases: RecoveryCase[];
        }>('/api/admin/reports'),
        apiRequest<{ users: User[] }>('/api/admin/users'),
      ]);
      setStats(ov.stats);
      setLost(rep.lost || []);
      setFound(rep.found || []);
      setVerifications(rep.verifications || []);
      setCases(rep.cases || []);
      setUsers(usr.users || []);
    } catch (err: any) {
      addToast({ title: 'Admin load failed', description: err.message, variant: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdminData();
  }, []);

  const moderateItem = async (type: 'lost' | 'found', id: string, action: 'approve' | 'flag' | 'reject') => {
    try {
      await apiRequest(`/api/admin/reports/${type}/${id}/moderate`, {
        method: 'PATCH',
        body: JSON.stringify({ action }),
      });
      addToast({ title: `Report ${action}ed`, variant: 'success' });
      loadAdminData();
    } catch (err: any) {
      addToast({ title: 'Action failed', description: err.message, variant: 'error' });
    }
  };

  const reviewVerification = async (id: string, decision: 'approved' | 'rejected') => {
    try {
      await apiRequest(`/api/verifications/${id}/review`, {
        method: 'POST',
        body: JSON.stringify({ decision }),
      });
      addToast({ title: `Verification ${decision}`, variant: 'success' });
      loadAdminData();
    } catch (err: any) {
      addToast({ title: 'Review failed', description: err.message, variant: 'error' });
    }
  };

  const resolveCase = async (id: string, resolution: 'recovered' | 'disputed') => {
    try {
      await apiRequest(`/api/admin/cases/${id}/resolve`, {
        method: 'POST',
        body: JSON.stringify({ resolution }),
      });
      addToast({ title: `Case marked ${resolution}`, variant: 'success' });
      loadAdminData();
    } catch (err: any) {
      addToast({ title: 'Update failed', description: err.message, variant: 'error' });
    }
  };

  const updateUser = async (id: string, payload: { role?: string; isSuspended?: boolean }) => {
    try {
      await apiRequest(`/api/admin/users/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      addToast({ title: 'User updated', variant: 'success' });
      loadAdminData();
    } catch (err: any) {
      addToast({ title: 'User update failed', description: err.message, variant: 'error' });
    }
  };

  const pieData = [
    { name: 'Lost', value: stats.totalLost, color: '#FF6B35' },
    { name: 'Found', value: stats.totalFound, color: '#3155D9' },
    { name: 'Pending Matches', value: stats.pendingMatches, color: '#F0445E' },
    { name: 'Recovered', value: stats.recoveredItems, color: '#C7F464' },
  ];

  const kpiCards = [
    { label: 'Total Users', val: stats.totalUsers, bg: 'bg-[#202020] text-[#FFF4E5]' },
    { label: 'Lost Reports', val: stats.totalLost, bg: 'bg-[#FF6B35] text-white' },
    { label: 'Found Reports', val: stats.totalFound, bg: 'bg-[#3155D9] text-white' },
    { label: 'Pending Matches', val: stats.pendingMatches, bg: 'bg-[#FFD6C2] text-[#202020]' },
    { label: 'Pending Verify', val: stats.pendingVerification, bg: 'bg-white text-[#202020]' },
    { label: 'Recovered', val: stats.recoveredItems, bg: 'bg-[#C7F464] text-[#202020]' },
    { label: 'Flagged Items', val: stats.flaggedReports, bg: 'bg-[#F0445E] text-white' },
  ];

  return (
    <DashboardLayout
      title="Administrator Console"
      subtitle="Platform moderation, verification audits, dispute resolution, and user governance"
    >
      {loading ? (
        <SkeletonCard />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-7 gap-3">
            {kpiCards.map((s) => (
              <div
                key={s.label}
                className={`rounded-2xl p-4 border-2 border-[#202020] shadow-brutalSm ${s.bg}`}
              >
                <p className="text-[11px] font-bold uppercase opacity-85">{s.label}</p>
                <p className="font-display font-bold text-3xl mt-1">
                  <AnimatedCounter value={s.val} />
                </p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <GlassCard className="lg:col-span-4 p-5">
              <h3 className="font-display font-bold text-base mb-2">Pipeline Breakdown</h3>
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={45} outerRadius={78} paddingAngle={3}>
                      {pieData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} stroke="#202020" strokeWidth={2} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex flex-wrap gap-2 justify-center text-[11px] font-bold">
                {pieData.map((d) => (
                  <span key={d.name} className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-full border border-[#202020]" style={{ background: d.color }} />
                    {d.name}: {d.value}
                  </span>
                ))}
              </div>
            </GlassCard>

            <GlassCard className="lg:col-span-8 p-5 space-y-4">
              <div className="flex flex-wrap gap-2 border-b border-[#E8DCCB] dark:border-[#3A322B] pb-3">
                {(['reports', 'verifications', 'cases', 'users'] as const).map((t) => (
                  <button
                    key={t}
                    onClick={() => setTab(t)}
                    className={`px-4 py-1.5 rounded-full text-xs font-bold capitalize border ${
                      tab === t
                        ? 'bg-[#202020] text-[#FFF4E5] border-[#202020]'
                        : 'bg-[#FFF4E5] dark:bg-[#181512] text-[#77716B] border-[#E8DCCB]'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>

              {tab === 'reports' && (
                <div className="space-y-2.5 max-h-96 overflow-y-auto">
                  {[
                    ...lost.map((i) => ({ ...i, _kind: 'lost' as const })),
                    ...found.map((i) => ({ ...i, _kind: 'found' as const })),
                  ].map((item) => (
                    <div
                      key={`${item._kind}-${item._id}`}
                      className="p-3 rounded-xl bg-[#FFF4E5] dark:bg-[#181512] border border-[#E8DCCB] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <span className="uppercase font-bold text-[10px] mr-2 px-2 py-0.5 rounded-full bg-[#202020] text-white">
                          {item._kind}
                        </span>
                        <strong className="text-[#202020] dark:text-[#FFF4E5]">{item.title}</strong>
                        <span className="ml-2 text-[#77716B]">({item.status})</span>
                      </div>
                      <div className="flex gap-1.5">
                        <button
                          onClick={() => moderateItem(item._kind, item._id, 'approve')}
                          className="px-2.5 py-1 rounded-lg bg-[#C7F464] text-[#202020] border border-[#202020] font-bold"
                        >
                          Approve
                        </button>
                        <button
                          onClick={() => moderateItem(item._kind, item._id, 'flag')}
                          className="px-2.5 py-1 rounded-lg bg-[#FFD6C2] text-[#202020] border border-[#202020] font-bold inline-flex items-center gap-1"
                        >
                          <Flag className="w-3 h-3" /> Flag
                        </button>
                        <button
                          onClick={() => moderateItem(item._kind, item._id, 'reject')}
                          className="px-2.5 py-1 rounded-lg bg-[#F0445E] text-white border border-[#202020] font-bold"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {tab === 'verifications' && (
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {verifications.map((v) => (
                    <div
                      key={v._id}
                      className="p-3.5 rounded-xl bg-[#FFF4E5] dark:bg-[#181512] border border-[#E8DCCB] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                    >
                      <div>
                        <p className="font-bold text-[#202020] dark:text-[#FFF4E5]">
                          {v.lostItem?.title} — {v.claimant?.name}
                        </p>
                        <p className="text-[#77716B]">
                          Status: <strong>{v.status}</strong> · AI Confidence:{' '}
                          <strong className="text-[#FF6B35]">{v.overallConfidence ?? 'N/A'}%</strong>
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => reviewVerification(v._id, 'approved')}
                          className="px-3 py-1.5 rounded-lg bg-[#C7F464] text-[#202020] border border-[#202020] font-bold inline-flex items-center gap-1"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                        </button>
                        <button
                          onClick={() => reviewVerification(v._id, 'rejected')}
                          className="px-3 py-1.5 rounded-lg bg-[#F0445E] text-white border border-[#202020] font-bold inline-flex items-center gap-1"
                        >
                          <XCircle className="w-3.5 h-3.5" /> Reject
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {tab === 'cases' && (
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {cases.map((c) => (
                    <div
                      key={c._id}
                      className="p-3.5 rounded-xl bg-[#FFF4E5] dark:bg-[#181512] border border-[#E8DCCB] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                    >
                      <div>
                        <p className="font-bold text-[#202020] dark:text-[#FFF4E5]">
                          {c.lostItem?.title} ({c.currentStage})
                        </p>
                        <p className="text-[#77716B]">
                          Claimant: {c.claimant?.name} · Finder: {c.finder?.name} · Status:{' '}
                          <strong>{c.status}</strong>
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => resolveCase(c._id, 'recovered')}
                          className="px-3 py-1.5 rounded-lg bg-[#C7F464] text-[#202020] border border-[#202020] font-bold"
                        >
                          Mark Recovered
                        </button>
                        <button
                          onClick={() => resolveCase(c._id, 'disputed')}
                          className="px-3 py-1.5 rounded-lg bg-[#F0445E] text-white border border-[#202020] font-bold inline-flex items-center gap-1"
                        >
                          <AlertOctagon className="w-3.5 h-3.5" /> Flag Dispute
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {tab === 'users' && (
                <div className="space-y-2.5 max-h-96 overflow-y-auto">
                  {users.map((u) => (
                    <div
                      key={u._id}
                      className="p-3 rounded-xl bg-[#FFF4E5] dark:bg-[#181512] border border-[#E8DCCB] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <Users className="w-4 h-4 text-[#FF6B35]" />
                        <div>
                          <strong className="text-[#202020] dark:text-[#FFF4E5]">{u.name}</strong>
                          <span className="ml-2 text-[#77716B]">{u.email}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <select
                          value={u.role}
                          onChange={(e) => updateUser(u._id, { role: e.target.value })}
                          className="px-2 py-1 rounded-lg bg-white dark:bg-[#221E1A] border border-[#202020]"
                        >
                          <option value="student">student</option>
                          <option value="finder">finder</option>
                          <option value="admin">admin</option>
                        </select>
                        <button
                          onClick={() => updateUser(u._id, { isSuspended: !u.isSuspended })}
                          className={`px-2.5 py-1 rounded-lg font-bold border border-[#202020] ${
                            u.isSuspended
                              ? 'bg-[#C7F464] text-[#202020]'
                              : 'bg-[#F0445E] text-white'
                          }`}
                        >
                          {u.isSuspended ? 'Restore' : 'Suspend'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </GlassCard>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
