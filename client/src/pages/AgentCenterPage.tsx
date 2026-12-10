import { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Bot,
  CheckCircle2,
  Cpu,
  RefreshCw,
} from 'lucide-react';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { SkeletonCard } from '../components/ui/Primitives';
import { apiRequest } from '../lib/api';
import { getSocket } from '../lib/socket';
import { engineLabel, formatRelativeTime } from '../lib/utils';
import type { AgentActivity, AgentSummary } from '../types';
import { useToast } from '../context/ToastContext';

// Exact Agent Identity Color Map requested:
// Analysis: Orange, Image: Cobalt, Matching: Coral, Verification: Lime, Notification: Black, Recovery: Peach
const AGENT_STYLES: Record<
  string,
  { card: string; badge: string; bar: string; roleTag: string }
> = {
  'Report Analysis Agent': {
    card: 'bg-[#FF6B35] text-white',
    badge: 'bg-white text-[#202020]',
    bar: 'bg-white',
    roleTag: 'ORANGE · PARSER',
  },
  'Image Analysis Agent': {
    card: 'bg-[#3155D9] text-white',
    badge: 'bg-[#C7F464] text-[#202020]',
    bar: 'bg-[#C7F464]',
    roleTag: 'COBALT · VISION',
  },
  'Matchmaking Agent': {
    card: 'bg-[#F0445E] text-white',
    badge: 'bg-white text-[#202020]',
    bar: 'bg-white',
    roleTag: 'CORAL · SCORING',
  },
  'Verification Agent': {
    card: 'bg-[#C7F464] text-[#202020]',
    badge: 'bg-[#202020] text-[#C7F464]',
    bar: 'bg-[#202020]',
    roleTag: 'LIME · SECURITY',
  },
  'Notification Agent': {
    card: 'bg-[#202020] text-[#FFF4E5]',
    badge: 'bg-[#FF6B35] text-white',
    bar: 'bg-[#FF6B35]',
    roleTag: 'BLACK · DISPATCH',
  },
  'Recovery Coordinator Agent': {
    card: 'bg-[#FFD6C2] text-[#202020]',
    badge: 'bg-[#202020] text-white',
    bar: 'bg-[#FF6B35]',
    roleTag: 'PEACH · HANDOVER',
  },
};

const WORKFLOW_PIPELINE = [
  'Report Analysis Agent',
  'Image Analysis Agent',
  'Matchmaking Agent',
  'Verification Agent',
  'Notification Agent',
  'Recovery Coordinator Agent',
];

export function AgentCenterPage() {
  const { addToast } = useToast();
  const [agents, setAgents] = useState<AgentSummary[]>([]);
  const [activities, setActivities] = useState<AgentActivity[]>([]);
  const [geminiEnabled, setGeminiEnabled] = useState(false);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{
        geminiEnabled: boolean;
        agents: AgentSummary[];
        activities: AgentActivity[];
      }>('/api/agents/activities');
      setGeminiEnabled(res.geminiEnabled);
      setAgents(res.agents || []);
      setActivities(res.activities || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const socket = getSocket();
    const onActivity = (act: AgentActivity) => {
      setActivities((prev) => [act, ...prev.filter((a) => a._id !== act._id)].slice(0, 40));
      setAgents((prev) =>
        prev.map((ag) =>
          ag.agentName === act.agentName
            ? {
                ...ag,
                latestTask: act.task,
                status: act.status as any,
                progress: act.progress,
                lastActivity: act.createdAt,
                engineSource: act.engineSource,
              }
            : ag
        )
      );
    };
    socket.on('agent:activity', onActivity);
    return () => {
      socket.off('agent:activity', onActivity);
    };
  }, []);

  const handleAutonomousScan = async () => {
    setRunning(true);
    try {
      const res = await apiRequest<{ scannedItems: number; matchesFound: number }>(
        '/api/agents/run-scan',
        { method: 'POST' }
      );
      addToast({
        title: 'Autonomous Agent Sweep Complete',
        description: `Scanned ${res.scannedItems} lost reports; generated/updated ${res.matchesFound} match scores.`,
        variant: 'success',
      });
      loadData();
    } catch (err: any) {
      addToast({ title: 'Sweep failed', description: err.message, variant: 'error' });
    } finally {
      setRunning(false);
    }
  };

  return (
    <DashboardLayout
      title="Agent Operations Control Room"
      subtitle="Clean white telemetry deck with color-coded agent identity cards and connected workflow steps"
      actions={
        <button
          onClick={handleAutonomousScan}
          disabled={running}
          className="btn-sunset px-4 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${running ? 'animate-spin' : ''}`} />
          {running ? 'Running Sweep...' : 'Trigger Agent Sweep'}
        </button>
      }
    >
      {/* Clean White Operations Control Room Surface */}
      <div className="bg-white dark:bg-[#221E1A] rounded-3xl border-2 border-[#202020] dark:border-[#E8DCCB] shadow-brutal p-5 sm:p-7 space-y-6">
        {/* Runtime Header & Connected Pipeline Strip */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b-2 border-[#E8DCCB] dark:border-[#3A322B]">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#FFF4E5] border-2 border-[#202020] flex items-center justify-center">
              <Cpu className="w-5 h-5 text-[#FF6B35]" />
            </div>
            <div>
              <p className="text-sm font-bold text-[#202020] dark:text-[#FFF4E5]">
                Active AI Runtime:{' '}
                <span className="text-[#3155D9] dark:text-[#FF6B35]">
                  {geminiEnabled
                    ? 'Gemini Multimodal API Connected'
                    : 'Deterministic Fallback + Demo Simulation Engine'}
                </span>
              </p>
              <p className="text-xs text-[#77716B] dark:text-[#B8AEA4]">
                Real-time Socket.IO event bus · Automatic retry on transient errors
              </p>
            </div>
          </div>

          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#C7F464] border-2 border-[#202020] text-[#202020] text-xs font-bold self-start">
            <span className="w-2 h-2 rounded-full bg-[#202020] animate-ping" />
            CONTROL ROOM ONLINE
          </div>
        </div>

        {/* Connected Workflow Pipeline Steps */}
        <div className="p-4 rounded-2xl bg-[#FFF4E5] dark:bg-[#181512] border border-[#E8DCCB] dark:border-[#3A322B]">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#77716B] mb-3">
            Connected Agent Orchestration Chain
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {WORKFLOW_PIPELINE.map((name, idx) => {
              const st = AGENT_STYLES[name] || AGENT_STYLES['Report Analysis Agent'];
              return (
                <div key={name} className="flex items-center gap-2">
                  <span
                    className={`px-3 py-1.5 rounded-xl border-2 border-[#202020] text-xs font-bold ${st.card}`}
                  >
                    {idx + 1}. {name.replace(' Agent', '')}
                  </span>
                  {idx < WORKFLOW_PIPELINE.length - 1 && (
                    <ArrowRight className="w-4 h-4 text-[#202020] dark:text-[#FFF4E5] shrink-0" />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        ) : (
          <>
            {/* 6 Colored Agent Identity Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {agents.map((ag) => {
                const style =
                  AGENT_STYLES[ag.agentName] || AGENT_STYLES['Report Analysis Agent'];
                return (
                  <div
                    key={ag.agentName}
                    className={`rounded-2xl p-5 border-2 border-[#202020] shadow-brutalSm space-y-3.5 transition-transform hover:-translate-y-0.5 ${style.card}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] font-bold uppercase tracking-wider opacity-85">
                        {style.roleTag}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border border-[#202020] ${style.badge}`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            ag.status === 'processing'
                              ? 'bg-[#FF6B35] animate-ping'
                              : 'bg-current'
                          }`}
                        />
                        {ag.status}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <Bot className="w-5 h-5 shrink-0" />
                      <h3 className="font-display font-bold text-lg leading-tight">
                        {ag.agentName}
                      </h3>
                    </div>

                    <p className="text-xs opacity-90 line-clamp-2 min-h-[2rem] font-medium">
                      {ag.latestTask}
                    </p>

                    <div>
                      <div className="flex justify-between text-[11px] font-bold mb-1">
                        <span>Workflow Progress</span>
                        <span className="font-mono">{ag.progress}%</span>
                      </div>
                      <div className="h-2 rounded-full bg-black/15 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${style.bar}`}
                          style={{ width: `${ag.progress}%` }}
                        />
                      </div>
                    </div>

                    <div className="pt-2 border-t border-current/20 flex items-center justify-between text-[11px] font-semibold">
                      <span>
                        Runs: {ag.totalCompleted} · Retries: {ag.retryCount}
                      </span>
                      <span className="font-mono">{formatRelativeTime(ag.lastActivity)}</span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Live Execution Stream */}
            <div className="pt-2 space-y-3">
              <h2 className="font-display font-bold text-lg text-[#202020] dark:text-[#FFF4E5] flex items-center gap-2">
                <Activity className="w-5 h-5 text-[#FF6B35]" /> Live Telemetry Feed
              </h2>
              <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
                {activities.map((a) => (
                  <div
                    key={a._id}
                    className="p-3.5 rounded-2xl bg-[#FFF4E5] dark:bg-[#181512] border border-[#E8DCCB] dark:border-[#3A322B] flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        {a.status === 'failed' ? (
                          <AlertTriangle className="w-4 h-4 text-[#F0445E]" />
                        ) : (
                          <CheckCircle2 className="w-4 h-4 text-[#3155D9]" />
                        )}
                        <span className="text-xs font-bold text-[#202020] dark:text-[#FFF4E5]">
                          {a.agentName}
                        </span>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-white dark:bg-[#221E1A] border border-[#202020] font-mono font-bold text-[#202020] dark:text-[#FFF4E5]">
                          {engineLabel(a.engineSource)}
                        </span>
                      </div>
                      <p className="text-xs font-medium text-[#202020] dark:text-[#FFF4E5]">
                        {a.task}
                      </p>
                      {a.details && <p className="text-[11px] text-[#77716B]">{a.details}</p>}
                    </div>
                    <div className="text-[11px] font-mono text-[#77716B] shrink-0 text-right">
                      <div className="font-bold text-[#FF6B35]">{a.durationMs}ms</div>
                      <div>{formatRelativeTime(a.createdAt)}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
