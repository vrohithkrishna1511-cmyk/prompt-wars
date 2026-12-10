import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeftRight,
  CheckCircle2,
  Eye,
  KeyRound,
  MessageSquare,
  RefreshCw,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { EmptyState, GlassCard, SkeletonCard } from '../components/ui/Primitives';
import { ConfidenceRing, ScoreBreakdownBars } from '../components/ai/ConfidenceRing';
import { apiRequest } from '../lib/api';
import { confidenceColorClasses, engineLabel, formatDate } from '../lib/utils';
import type { MatchItem } from '../types';
import { useToast } from '../context/ToastContext';

export function AiMatchesPage() {
  const navigate = useNavigate();
  const { addToast } = useToast();
  const [matches, setMatches] = useState<MatchItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [levelFilter, setLevelFilter] = useState('All');
  const [selectedMatch, setSelectedMatch] = useState<MatchItem | null>(null);
  const [actionBusy, setActionBusy] = useState<string | null>(null);

  const loadMatches = async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ level: levelFilter });
      const res = await apiRequest<{ matches: MatchItem[] }>(`/api/matches?${qs.toString()}`);
      setMatches((res.matches || []).filter((m) => m.status !== 'rejected'));
    } catch (err: any) {
      addToast({ title: 'Failed to load matches', description: err.message, variant: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMatches();
  }, [levelFilter]);

  const handleRunScan = async () => {
    setScanning(true);
    try {
      const res = await apiRequest<{ matchesEvaluated: number }>('/api/matches/recompute', {
        method: 'POST',
      });
      addToast({
        title: 'AI Matchmaking scan complete',
        description: `Evaluated ${res.matchesEvaluated} candidate pairings across open reports.`,
        variant: 'success',
      });
      loadMatches();
    } catch (err: any) {
      addToast({ title: 'Scan failed', description: err.message, variant: 'error' });
    } finally {
      setScanning(false);
    }
  };

  const handleVerifyOwnership = async (match: MatchItem) => {
    setActionBusy(match._id);
    try {
      await apiRequest('/api/verifications/start', {
        method: 'POST',
        body: JSON.stringify({ matchId: match._id }),
      });
      addToast({
        title: 'Ownership verification started',
        description: 'Verification Agent generated private questions for this match.',
        variant: 'success',
      });
      navigate('/dashboard/verification');
    } catch (err: any) {
      addToast({ title: 'Could not start verification', description: err.message, variant: 'error' });
    } finally {
      setActionBusy(null);
    }
  };

  const handleRejectMatch = async (match: MatchItem) => {
    setActionBusy(match._id);
    try {
      await apiRequest(`/api/matches/${match._id}/reject`, {
        method: 'POST',
        body: JSON.stringify({ reason: 'Rejected after visual comparison' }),
      });
      setMatches((prev) => prev.filter((m) => m._id !== match._id));
      if (selectedMatch?._id === match._id) setSelectedMatch(null);
      addToast({ title: 'Match dismissed', variant: 'info' });
    } catch (err: any) {
      addToast({ title: 'Error', description: err.message, variant: 'error' });
    } finally {
      setActionBusy(null);
    }
  };

  const handleContactFinder = async (match: MatchItem) => {
    const finderId = match.foundItem?.finder?._id;
    if (!finderId) {
      addToast({ title: 'Finder contact protected; use security desk', variant: 'info' });
      return;
    }
    setActionBusy(match._id);
    try {
      await apiRequest('/api/messages/conversations/start', {
        method: 'POST',
        body: JSON.stringify({
          recipientId: finderId,
          matchId: match._id,
          subject: `${match.lostItem?.title} ↔ ${match.foundItem?.title}`,
          initialMessage: `Hi! Our items were matched at ${match.confidenceScore}% confidence on RE:CLAIM AI. I would like to coordinate verification/pickup.`,
        }),
      });
      addToast({ title: 'Secure conversation opened', variant: 'success' });
      navigate('/dashboard/messages');
    } catch (err: any) {
      addToast({ title: 'Could not message finder', description: err.message, variant: 'error' });
    } finally {
      setActionBusy(null);
    }
  };

  return (
    <DashboardLayout
      title="AI Match Discovery"
      subtitle="Side-by-side comparison · Lime = Matching Attributes · Coral = Differences"
      actions={
        <button
          onClick={handleRunScan}
          disabled={scanning}
          className="btn-sunset px-4 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-60"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${scanning ? 'animate-spin' : ''}`} />
          {scanning ? 'Scanning...' : 'Run AI Scan'}
        </button>
      }
    >
      <div className="space-y-6">
        {/* Disclaimer & Level Filter */}
        <GlassCard className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-2.5 text-xs text-[#202020] dark:text-[#FFF4E5]">
            <div className="p-1.5 rounded-lg bg-[#FFD6C2] border border-[#202020] shrink-0">
              <AlertTriangle className="w-4 h-4 text-[#FF6B35]" />
            </div>
            <span>
              <strong>Ownership Notice:</strong> AI confidence identifies a potential match only and{' '}
              <u>does not prove ownership</u>. Private verification questions and human review are
              required before handover.
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {(['All', 'High', 'Medium', 'Low'] as const).map((lvl) => (
              <button
                key={lvl}
                onClick={() => setLevelFilter(lvl)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors ${
                  levelFilter === lvl
                    ? 'bg-[#202020] text-[#FFF4E5] border-[#202020]'
                    : 'bg-[#FFF4E5] dark:bg-[#181512] text-[#77716B] border-[#E8DCCB]'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>
        </GlassCard>

        {loading ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <SkeletonCard />
            <SkeletonCard />
          </div>
        ) : matches.length === 0 ? (
          <EmptyState
            icon={Sparkles}
            title="No matches in this confidence tier"
            description="Try switching the confidence filter to All or run a new autonomous matchmaking scan."
            action={
              <button onClick={handleRunScan} className="btn-sunset px-5 py-2.5 rounded-full text-sm font-bold">
                Run AI Scan Now
              </button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            {matches.map((m) => (
              <GlassCard key={m._id} hover className="p-6 flex flex-col justify-between space-y-5">
                {/* Header with Large Orange Circular Confidence Indicator */}
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`px-3 py-0.5 rounded-full text-[11px] font-bold border ${confidenceColorClasses(
                          m.confidenceLevel
                        )}`}
                      >
                        {m.confidenceLevel} Confidence
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[#FFF4E5] dark:bg-[#181512] text-[#77716B] border border-[#E8DCCB]">
                        {engineLabel(m.engineSource)}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold capitalize bg-[#FFD6C2] text-[#202020] border border-[#202020]">
                        {m.status}
                      </span>
                    </div>
                    <h3 className="font-display font-bold text-lg text-[#202020] dark:text-[#FFF4E5]">
                      {m.lostItem?.title}
                    </h3>
                    <p className="text-xs text-[#77716B] dark:text-[#B8AEA4]">
                      Distance: <strong>~{m.distanceMeters}m</strong> · Time Gap:{' '}
                      <strong>{Math.abs(m.timeDifferenceHours)}h</strong>
                    </p>
                  </div>

                  {/* Large Orange Circular Confidence Ring */}
                  <ConfidenceRing score={m.confidenceScore} level={m.confidenceLevel} size={88} />
                </div>

                {/* Side-by-Side Comparison Photos */}
                <div className="grid grid-cols-11 gap-2.5 items-center">
                  <div className="col-span-5 p-3 rounded-2xl bg-[#FFF4E5] dark:bg-[#181512] border border-[#E8DCCB] dark:border-[#3A322B]">
                    <img
                      src={m.lostItem?.images?.[0] || '/uploads/demo-macbook.svg'}
                      alt={m.lostItem?.title}
                      className="w-full h-28 object-cover rounded-xl mb-2 border border-[#E8DCCB]"
                    />
                    <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-[#F0445E] text-white">
                      Lost
                    </span>
                    <p className="text-xs font-bold text-[#202020] dark:text-[#FFF4E5] truncate mt-1">
                      {m.lostItem?.title}
                    </p>
                    <p className="text-[11px] text-[#77716B] truncate">
                      {m.lostItem?.location?.name} · {formatDate(m.lostItem?.dateLost)}
                    </p>
                  </div>

                  <div className="col-span-1 flex justify-center">
                    <div className="w-8 h-8 rounded-full bg-[#FF6B35] border-2 border-[#202020] flex items-center justify-center text-white shadow-brutalSm">
                      <ArrowLeftRight className="w-3.5 h-3.5" />
                    </div>
                  </div>

                  <div className="col-span-5 p-3 rounded-2xl bg-[#FFF4E5] dark:bg-[#181512] border border-[#E8DCCB] dark:border-[#3A322B]">
                    <img
                      src={m.foundItem?.images?.[0] || '/uploads/demo-macbook-found.svg'}
                      alt={m.foundItem?.title}
                      className="w-full h-28 object-cover rounded-xl mb-2 border border-[#E8DCCB]"
                    />
                    <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-[#3155D9] text-white">
                      Found
                    </span>
                    <p className="text-xs font-bold text-[#202020] dark:text-[#FFF4E5] truncate mt-1">
                      {m.foundItem?.title}
                    </p>
                    <p className="text-[11px] text-[#77716B] truncate">
                      {m.foundItem?.location?.name} · {formatDate(m.foundItem?.dateFound)}
                    </p>
                  </div>
                </div>

                {/* AI Explanation + Lime Matches + Coral Differences */}
                <div className="space-y-2.5 text-xs">
                  <p className="text-[#202020] dark:text-[#FFF4E5] leading-relaxed font-medium">
                    {m.aiExplanation}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {m.matchingReasons?.slice(0, 2).map((r) => (
                      <span
                        key={r}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#C7F464] text-[#202020] border border-[#202020] text-[11px] font-bold"
                      >
                        <CheckCircle2 className="w-3 h-3 shrink-0" /> {r}
                      </span>
                    ))}
                    {m.differences?.slice(0, 1).map((d) => (
                      <span
                        key={d}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F0445E] text-white border border-[#202020] text-[11px] font-bold"
                      >
                        <AlertTriangle className="w-3 h-3 shrink-0" /> {d}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-3 border-t border-[#E8DCCB] dark:border-[#3A322B]">
                  <button
                    onClick={() => setSelectedMatch(m)}
                    className="btn-outline-ink px-2.5 py-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1"
                  >
                    <Eye className="w-3.5 h-3.5" /> View Match
                  </button>
                  <button
                    disabled={actionBusy === m._id}
                    onClick={() => handleVerifyOwnership(m)}
                    className="btn-sunset px-2.5 py-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1"
                  >
                    <KeyRound className="w-3.5 h-3.5" /> Verify
                  </button>
                  <button
                    disabled={actionBusy === m._id}
                    onClick={() => handleContactFinder(m)}
                    className="btn-cobalt px-2.5 py-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1"
                  >
                    <MessageSquare className="w-3.5 h-3.5" /> Contact
                  </button>
                  <button
                    disabled={actionBusy === m._id}
                    onClick={() => handleRejectMatch(m)}
                    className="px-2.5 py-2 rounded-xl text-xs font-bold bg-[#F0445E]/15 text-[#F0445E] border border-[#F0445E] hover:bg-[#F0445E] hover:text-white transition-colors inline-flex items-center justify-center gap-1"
                  >
                    <XCircle className="w-3.5 h-3.5" /> Reject
                  </button>
                </div>
              </GlassCard>
            ))}
          </div>
        )}
      </div>

      {/* Side-by-Side Comparison Modal */}
      {selectedMatch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#202020]/65 backdrop-blur-sm">
          <div className="w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-3xl p-6 sm:p-8 space-y-6 bg-white dark:bg-[#221E1A] border-2 border-[#202020] dark:border-[#E8DCCB] shadow-brutal">
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="inline-block px-3 py-0.5 rounded-full bg-[#FFD6C2] text-[#202020] border border-[#202020] text-xs font-bold uppercase">
                  Side-by-Side Comparison
                </span>
                <h2 className="font-display font-bold text-2xl text-[#202020] dark:text-[#FFF4E5] mt-2">
                  {selectedMatch.lostItem?.title} ↔ {selectedMatch.foundItem?.title}
                </h2>
              </div>
              <button
                onClick={() => setSelectedMatch(null)}
                className="p-2 rounded-xl border-2 border-[#202020] bg-[#FFF4E5] text-[#202020]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl bg-[#FFF4E5] dark:bg-[#181512] border-2 border-[#E8DCCB] space-y-2">
                <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-bold uppercase bg-[#F0445E] text-white">
                  Lost Report
                </span>
                <img
                  src={selectedMatch.lostItem?.images?.[0] || '/uploads/demo-macbook.svg'}
                  alt={selectedMatch.lostItem?.title}
                  className="w-full h-44 object-cover rounded-xl border border-[#E8DCCB]"
                />
                <p className="font-display font-bold text-base">{selectedMatch.lostItem?.title}</p>
                <p className="text-xs text-[#77716B]">{selectedMatch.lostItem?.description}</p>
                <p className="text-xs">
                  <strong>Location:</strong> {selectedMatch.lostItem?.location?.name}
                </p>
                <p className="text-xs">
                  <strong>Date:</strong> {formatDate(selectedMatch.lostItem?.dateLost)}
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-[#FFF4E5] dark:bg-[#181512] border-2 border-[#E8DCCB] space-y-2">
                <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-bold uppercase bg-[#3155D9] text-white">
                  Found Submission
                </span>
                <img
                  src={selectedMatch.foundItem?.images?.[0] || '/uploads/demo-macbook-found.svg'}
                  alt={selectedMatch.foundItem?.title}
                  className="w-full h-44 object-cover rounded-xl border border-[#E8DCCB]"
                />
                <p className="font-display font-bold text-base">{selectedMatch.foundItem?.title}</p>
                <p className="text-xs text-[#77716B]">{selectedMatch.foundItem?.description}</p>
                <p className="text-xs">
                  <strong>Location:</strong> {selectedMatch.foundItem?.location?.name}
                </p>
                <p className="text-xs">
                  <strong>Storage:</strong> {selectedMatch.foundItem?.storageLocation}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              <div className="md:col-span-5 flex flex-col items-center p-5 rounded-2xl bg-[#FFF4E5] dark:bg-[#181512] border-2 border-[#202020]">
                <ConfidenceRing
                  score={selectedMatch.confidenceScore}
                  level={selectedMatch.confidenceLevel}
                  size={120}
                />
                <p className="text-xs font-mono text-[#77716B] mt-3">
                  Distance: ~{selectedMatch.distanceMeters}m · Time Delta:{' '}
                  {Math.abs(selectedMatch.timeDifferenceHours)}h
                </p>
                <p className="text-xs text-center font-bold text-[#FF6B35] mt-2">
                  {selectedMatch.recommendedAction}
                </p>
              </div>
              <div className="md:col-span-7">
                <ScoreBreakdownBars breakdown={selectedMatch.scoreBreakdown} />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-4 rounded-2xl bg-[#C7F464] border-2 border-[#202020] text-[#202020] space-y-1.5">
                <p className="font-display font-bold text-sm">Matching Attributes (Lime)</p>
                {selectedMatch.matchingReasons?.map((r) => (
                  <p key={r} className="font-medium">✓ {r}</p>
                ))}
              </div>
              <div className="p-4 rounded-2xl bg-[#F0445E] border-2 border-[#202020] text-white space-y-1.5">
                <p className="font-display font-bold text-sm">Differences &amp; Caveats (Coral)</p>
                {selectedMatch.differences?.length ? (
                  selectedMatch.differences.map((d) => <p key={d} className="font-medium">! {d}</p>)
                ) : (
                  <p>• No major conflicts detected.</p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap justify-end gap-3 pt-2">
              <button
                onClick={() => handleRejectMatch(selectedMatch)}
                className="px-4 py-2.5 rounded-xl text-xs font-bold bg-[#F0445E] text-white border-2 border-[#202020]"
              >
                Reject Match
              </button>
              <button
                onClick={() => handleContactFinder(selectedMatch)}
                className="btn-cobalt px-4 py-2.5 rounded-xl text-xs font-bold"
              >
                Contact Finder
              </button>
              <button
                onClick={() => handleVerifyOwnership(selectedMatch)}
                className="btn-sunset px-5 py-2.5 rounded-xl text-xs font-bold"
              >
                Proceed to Ownership Verification
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
