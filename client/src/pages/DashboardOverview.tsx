import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import {
  AlertCircle,
  ArrowRight,
  Bot,
  CheckCircle2,
  FilePlus2,
  MapPin,
  PackageCheck,
  Sparkles,
} from 'lucide-react';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { AnimatedCounter, GlassCard, SkeletonCard } from '../components/ui/Primitives';
import { ConfidenceRing } from '../components/ai/ConfidenceRing';
import { CampusMap } from '../components/maps/CampusMap';
import { apiRequest } from '../lib/api';
import { formatRelativeTime } from '../lib/utils';
import type { AgentActivity, ItemReport, MatchItem, RecoveryCase } from '../types';

export function DashboardOverview() {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totals: {
      totalLost: 0,
      totalFound: 0,
      potentialMatches: 0,
      recoveredItems: 0,
    },
    categories: [] as { category: string; lost: number; found: number }[],
    topLocations: [] as { name: string; count: number }[],
  });
  const [matches, setMatches] = useState<MatchItem[]>([]);
  const [items, setItems] = useState<ItemReport[]>([]);
  const [cases, setCases] = useState<RecoveryCase[]>([]);
  const [activities, setActivities] = useState<AgentActivity[]>([]);

  useEffect(() => {
    Promise.all([
      apiRequest<typeof stats>('/api/items/stats'),
      apiRequest<{ matches: MatchItem[] }>('/api/matches'),
      apiRequest<{ items: ItemReport[] }>('/api/items/browse?type=all'),
      apiRequest<{ cases: RecoveryCase[] }>('/api/recovery'),
      apiRequest<{ activities: AgentActivity[] }>('/api/agents/activities'),
    ])
      .then(([s, m, b, r, a]) => {
        setStats(s);
        setMatches((m.matches || []).filter((x) => x.status !== 'rejected').slice(0, 4));
        setItems((b.items || []).slice(0, 12));
        setCases((r.cases || []).slice(0, 3));
        setActivities((a.activities || []).slice(0, 5));
      })
      .finally(() => setLoading(false));
  }, []);

  // Distinctive color-blocked KPI cards: Orange, Coral, Lime, Cobalt
  const kpis = [
    {
      label: 'Total Lost Reports',
      value: stats.totals.totalLost,
      icon: AlertCircle,
      cardClass: 'bg-[#FF6B35] text-white',
      iconWrap: 'bg-white/20 text-white border-white/40',
    },
    {
      label: 'Found Items Logged',
      value: stats.totals.totalFound,
      icon: PackageCheck,
      cardClass: 'bg-[#F0445E] text-white',
      iconWrap: 'bg-white/20 text-white border-white/40',
    },
    {
      label: 'Potential AI Matches',
      value: stats.totals.potentialMatches,
      icon: Sparkles,
      cardClass: 'bg-[#C7F464] text-[#202020]',
      iconWrap: 'bg-[#202020] text-[#C7F464] border-[#202020]',
    },
    {
      label: 'Recovered Items',
      value: stats.totals.recoveredItems,
      icon: CheckCircle2,
      cardClass: 'bg-[#3155D9] text-white',
      iconWrap: 'bg-white/20 text-white border-white/40',
    },
  ];

  const mapPins = items
    .filter((i) => i.location?.coordinates)
    .map((i) => ({
      id: i._id,
      title: i.title,
      type: (i.itemType === 'found' ? 'found' : 'lost') as 'lost' | 'found',
      lat: i.location.coordinates.lat,
      lng: i.location.coordinates.lng,
      subtitle: `${i.itemType?.toUpperCase()} · ${i.location.name}`,
    }));

  return (
    <DashboardLayout
      title="Recovery Overview"
      subtitle="Live AI match recommendations, spatial activity, and autonomous agent telemetry"
      actions={
        <div className="hidden sm:flex items-center gap-2.5">
          <Link
            to="/dashboard/report-lost"
            className="btn-sunset px-4 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5"
          >
            <FilePlus2 className="w-3.5 h-3.5" /> Report Lost
          </Link>
          <Link
            to="/dashboard/report-found"
            className="btn-outline-ink px-4 py-2 rounded-full text-xs font-bold"
          >
            Report Found
          </Link>
        </div>
      }
    >
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          {/* Distinctive Color-Blocked KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {kpis.map((k) => {
              const Icon = k.icon;
              return (
                <div
                  key={k.label}
                  className={`rounded-2xl p-5 border-2 border-[#202020] shadow-brutalSm transition-transform hover:-translate-y-0.5 flex items-center justify-between ${k.cardClass}`}
                >
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider opacity-85">{k.label}</p>
                    <p className="font-display font-bold text-4xl sm:text-5xl mt-1 tracking-tight">
                      <AnimatedCounter value={k.value} />
                    </p>
                  </div>
                  <div className={`w-12 h-12 rounded-2xl border-2 flex items-center justify-center ${k.iconWrap}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Charts & Location Map */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <GlassCard className="lg:col-span-7 p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="font-display font-bold text-lg text-[#202020] dark:text-[#FFF4E5]">
                    Category Distribution (Lost vs Found)
                  </h2>
                  <p className="text-xs text-[#77716B] dark:text-[#B8AEA4]">
                    Orange = Lost Reports · Cobalt = Found Submissions
                  </p>
                </div>
              </div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats.categories}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E8DCCB" />
                    <XAxis
                      dataKey="category"
                      tick={{ fill: '#77716B', fontSize: 10 }}
                      interval={0}
                      angle={-18}
                      textAnchor="end"
                      height={48}
                    />
                    <YAxis tick={{ fill: '#77716B', fontSize: 11 }} allowDecimals={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        borderColor: '#202020',
                        borderWidth: '2px',
                        borderRadius: '12px',
                        color: '#202020',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="lost" name="Lost" fill="#FF6B35" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="found" name="Found" fill="#3155D9" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </GlassCard>

            <GlassCard className="lg:col-span-5 p-6 flex flex-col justify-between space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-display font-bold text-lg text-[#202020] dark:text-[#FFF4E5] flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-[#FF6B35]" /> Campus Activity Map
                  </h2>
                  <p className="text-xs text-[#77716B] dark:text-[#B8AEA4]">
                    Coral = Lost · Cobalt = Found
                  </p>
                </div>
                <Link to="/dashboard/browse" className="text-xs font-bold text-[#3155D9] hover:underline">
                  View All
                </Link>
              </div>
              <CampusMap pins={mapPins} height="220px" />
              <div className="flex flex-wrap gap-1.5">
                {stats.topLocations.slice(0, 4).map((loc) => (
                  <span
                    key={loc.name}
                    className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#FFF4E5] dark:bg-[#181512] border border-[#E8DCCB] dark:border-[#3A322B] text-[#202020] dark:text-[#FFF4E5]"
                  >
                    {loc.name}: <strong className="text-[#FF6B35]">{loc.count}</strong>
                  </span>
                ))}
              </div>
            </GlassCard>
          </div>

          {/* AI Match Recommendations & Recent Activity */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <GlassCard className="lg:col-span-7 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-display font-bold text-lg text-[#202020] dark:text-[#FFF4E5]">
                    AI Match Recommendations
                  </h2>
                  <p className="text-xs text-[#77716B] dark:text-[#B8AEA4]">
                    Top-scoring candidate pairs ready for private verification
                  </p>
                </div>
                <Link
                  to="/dashboard/matches"
                  className="text-xs font-bold text-[#FF6B35] inline-flex items-center gap-1 hover:underline"
                >
                  Open Discovery <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="space-y-3">
                {matches.map((m) => (
                  <div
                    key={m._id}
                    className="p-3.5 rounded-2xl bg-[#FFF4E5] dark:bg-[#181512] border border-[#E8DCCB] dark:border-[#3A322B] flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <ConfidenceRing score={m.confidenceScore} level={m.confidenceLevel} size={60} />
                      <div className="min-w-0">
                        <p className="font-bold text-sm text-[#202020] dark:text-[#FFF4E5] truncate">
                          {m.lostItem?.title} ↔ {m.foundItem?.title}
                        </p>
                        <p className="text-xs text-[#77716B] dark:text-[#B8AEA4] truncate mt-0.5">
                          {m.distanceMeters}m apart · {m.matchingReasons?.[0]}
                        </p>
                      </div>
                    </div>
                    <Link
                      to="/dashboard/matches"
                      className="shrink-0 px-3.5 py-2 rounded-xl bg-[#3155D9] text-white text-xs font-bold hover:bg-[#202020] transition-colors"
                    >
                      Inspect
                    </Link>
                  </div>
                ))}
              </div>
            </GlassCard>

            <div className="lg:col-span-5 space-y-6">
              {/* Recovery Progress */}
              <GlassCard className="p-6 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-display font-bold text-lg text-[#202020] dark:text-[#FFF4E5]">
                    Recovery Progress
                  </h2>
                  <Link to="/dashboard/my-reports" className="text-xs font-bold text-[#3155D9]">
                    Track Cases
                  </Link>
                </div>
                {cases.length === 0 ? (
                  <p className="text-xs text-[#77716B]">No active recovery cases yet.</p>
                ) : (
                  cases.map((c) => (
                    <div
                      key={c._id}
                      className="p-3.5 rounded-2xl bg-[#FFF4E5] dark:bg-[#181512] border border-[#E8DCCB] dark:border-[#3A322B]"
                    >
                      <div className="flex justify-between items-center text-xs font-bold">
                        <span className="truncate text-[#202020] dark:text-[#FFF4E5]">
                          {c.lostItem?.title}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-[#C7F464] text-[#202020] border border-[#202020] shrink-0 ml-2">
                          {c.currentStageIndex + 1}/7
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-white dark:bg-[#221E1A] border border-[#E8DCCB] mt-2 overflow-hidden">
                        <div
                          className="h-full bg-[#FF6B35] rounded-full"
                          style={{ width: `${((c.currentStageIndex + 1) / 7) * 100}%` }}
                        />
                      </div>
                      <p className="text-[11px] text-[#77716B] dark:text-[#B8AEA4] mt-1.5 font-medium">
                        {c.currentStage}
                      </p>
                    </div>
                  ))
                )}
              </GlassCard>

              {/* Agent Activity Feed */}
              <GlassCard className="p-6 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-display font-bold text-lg text-[#202020] dark:text-[#FFF4E5] flex items-center gap-1.5">
                    <Bot className="w-4 h-4 text-[#FF6B35]" /> Agent Control Feed
                  </h2>
                  <Link to="/dashboard/agents" className="text-xs font-bold text-[#FF6B35]">
                    Control Room
                  </Link>
                </div>
                <div className="space-y-2.5">
                  {activities.map((a) => (
                    <div key={a._id} className="text-xs flex items-start justify-between gap-2 pb-2 border-b border-[#E8DCCB]/70 dark:border-[#3A322B] last:border-0">
                      <div className="min-w-0">
                        <p className="font-bold text-[#202020] dark:text-[#FFF4E5] truncate">
                          {a.agentName}
                        </p>
                        <p className="text-[#77716B] dark:text-[#B8AEA4] truncate">{a.task}</p>
                      </div>
                      <span className="text-[10px] font-mono text-[#77716B] shrink-0">
                        {formatRelativeTime(a.createdAt)}
                      </span>
                    </div>
                  ))}
                </div>
              </GlassCard>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
