import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, KeyRound, ShieldCheck, XCircle } from 'lucide-react';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { EmptyState, GlassCard, SkeletonCard } from '../components/ui/Primitives';
import { apiRequest } from '../lib/api';
import { engineLabel } from '../lib/utils';
import type { VerificationQuestion, VerificationSession } from '../types';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export function VerificationPage() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const [sessions, setSessions] = useState<VerificationSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [answerDrafts, setAnswerDrafts] = useState<Record<string, Record<string, string>>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadSessions = async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ sessions: VerificationSession[] }>('/api/verifications');
      setSessions(res.sessions || []);
    } catch (err: any) {
      addToast({ title: 'Error loading verifications', description: err.message, variant: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSessions();
  }, []);

  const handleAnswerChange = (sessionId: string, qId: string, val: string) => {
    setAnswerDrafts((prev) => ({
      ...prev,
      [sessionId]: { ...(prev[sessionId] || {}), [qId]: val },
    }));
  };

  const handleSubmitAnswers = async (session: VerificationSession) => {
    const drafts = answerDrafts[session._id] || {};
    const answers = session.questions.map((q) => ({
      questionId: q._id,
      answer: drafts[q._id] || q.claimantAnswer || '',
    }));

    setBusyId(session._id);
    try {
      const res = await apiRequest<{ session: VerificationSession }>(
        `/api/verifications/${session._id}/submit`,
        {
          method: 'POST',
          body: JSON.stringify({ answers }),
        }
      );
      setSessions((prev) => prev.map((s) => (s._id === session._id ? res.session : s)));
      addToast({
        title: 'Verification answers evaluated',
        description: `AI Confidence Assessment: ${res.session.overallConfidence}% (awaiting reviewer sign-off).`,
        variant: 'success',
      });
    } catch (err: any) {
      addToast({ title: 'Submission failed', description: err.message, variant: 'error' });
    } finally {
      setBusyId(null);
    }
  };

  const handleReview = async (session: VerificationSession, decision: 'approved' | 'rejected') => {
    setBusyId(session._id);
    try {
      const res = await apiRequest<{ session: VerificationSession }>(
        `/api/verifications/${session._id}/review`,
        {
          method: 'POST',
          body: JSON.stringify({
            decision,
            notes:
              decision === 'approved'
                ? 'Private verification details confirmed by authorized reviewer.'
                : 'Claimant answers did not match private inspection characteristics.',
          }),
        }
      );
      setSessions((prev) => prev.map((s) => (s._id === session._id ? res.session : s)));
      addToast({
        title: decision === 'approved' ? 'Verification Approved!' : 'Verification Declined',
        variant: decision === 'approved' ? 'success' : 'warning',
      });
    } catch (err: any) {
      addToast({ title: 'Review action failed', description: err.message, variant: 'error' });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <DashboardLayout
      title="AI Ownership Verification"
      subtitle="Zero-leak private challenges evaluated by Verification Agent and reviewed before physical handover"
    >
      {loading ? (
        <div className="space-y-4">
          <SkeletonCard />
        </div>
      ) : sessions.length === 0 ? (
        <EmptyState
          icon={KeyRound}
          title="No verification sessions yet"
          description="Select a potential match in AI Matches and click Verify to start a private ownership challenge."
        />
      ) : (
        <div className="space-y-6 max-w-4xl">
          {sessions.map((s) => {
            const isClaimant = s.claimant?._id === user?._id;
            const isReviewer = user?.role === 'admin' || s.finder?._id === user?._id;

            return (
              <GlassCard key={s._id} className="p-6 space-y-5 border-2 border-[#202020] shadow-brutalSm">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E8DCCB] dark:border-[#3A322B]">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-3 py-0.5 rounded-full text-xs font-bold uppercase bg-[#C7F464] text-[#202020] border border-[#202020]">
                        {s.status}
                      </span>
                      <span className="text-[11px] font-mono text-[#77716B]">
                        {engineLabel(s.engineSource)}
                      </span>
                    </div>
                    <h2 className="font-display font-bold text-xl text-[#202020] dark:text-[#FFF4E5] mt-1.5">
                      {s.lostItem?.title} ↔ {s.foundItem?.title}
                    </h2>
                    <p className="text-xs text-[#77716B] dark:text-[#B8AEA4]">
                      Claimant: {s.claimant?.name} · Storage: {s.foundItem?.storageLocation}
                    </p>
                  </div>

                  {s.overallConfidence !== null && (
                    <div className="px-4 py-2.5 rounded-2xl bg-[#FF6B35] text-white border-2 border-[#202020] text-center shrink-0">
                      <span className="text-[10px] uppercase tracking-wider block font-bold opacity-90">
                        AI Confidence
                      </span>
                      <span className="font-display font-bold text-2xl">
                        {s.overallConfidence}%
                      </span>
                    </div>
                  )}
                </div>

                {/* Questions */}
                <div className="space-y-4">
                  {s.questions.map((q: VerificationQuestion, idx: number) => (
                    <div
                      key={q._id}
                      className="p-4 rounded-2xl bg-[#FFF4E5] dark:bg-[#181512] border border-[#E8DCCB] dark:border-[#3A322B] space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-bold text-[#202020] dark:text-[#FFF4E5]">
                          Q{idx + 1}. {q.prompt}
                        </p>
                        {q.aiEvaluationScore !== null && q.aiEvaluationScore !== undefined && (
                          <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-[#3155D9] text-white shrink-0">
                            {q.aiEvaluationScore}%
                          </span>
                        )}
                      </div>
                      {q.hint && <p className="text-xs text-[#77716B]">Hint: {q.hint}</p>}

                      {s.status === 'awaiting-answers' && (isClaimant || user?.role === 'admin') ? (
                        <textarea
                          rows={2}
                          value={answerDrafts[s._id]?.[q._id] ?? q.claimantAnswer ?? ''}
                          onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                            handleAnswerChange(s._id, q._id, e.target.value)
                          }
                          placeholder="Enter your private ownership detail..."
                          className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#221E1A] border border-[#202020] text-sm"
                        />
                      ) : (
                        <div className="p-3 rounded-xl bg-white dark:bg-[#221E1A] border border-[#E8DCCB] text-xs text-[#202020] dark:text-[#FFF4E5]">
                          <strong>Claimant Answer:</strong> {q.claimantAnswer || 'Not submitted yet'}
                        </div>
                      )}

                      {isReviewer && q.referenceAnswer && (
                        <div className="p-3 rounded-xl bg-[#C7F464] border border-[#202020] text-xs text-[#202020]">
                          <strong>Private Reference (Reviewer Only):</strong> {q.referenceAnswer}
                        </div>
                      )}

                      {q.aiEvaluationNote && (
                        <p className="text-xs text-[#77716B] italic">Agent Note: {q.aiEvaluationNote}</p>
                      )}
                    </div>
                  ))}
                </div>

                {/* Assessment & Flags */}
                {s.aiAssessment && (
                  <div className="p-4 rounded-2xl bg-[#FFD6C2] border-2 border-[#202020] text-xs text-[#202020] space-y-2">
                    <p className="font-bold flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-[#FF6B35]" /> Verification Agent Assessment
                    </p>
                    <p className="font-medium">{s.aiAssessment}</p>
                    {s.suspiciousFlags?.length > 0 && (
                      <div className="pt-1 text-[#F0445E] font-bold space-y-1">
                        {s.suspiciousFlags.map((flag: string) => (
                          <p key={flag} className="flex items-center gap-1.5">
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0" /> {flag}
                          </p>
                        ))}
                      </div>
                    )}
                    <p className="text-[11px] opacity-80">
                      AI confidence alone does not prove ownership. Human confirmation completes verification.
                    </p>
                  </div>
                )}

                {/* Actions */}
                <div className="flex flex-wrap justify-end gap-3 pt-2">
                  {s.status === 'awaiting-answers' && (isClaimant || user?.role === 'admin') && (
                    <button
                      disabled={busyId === s._id}
                      onClick={() => handleSubmitAnswers(s)}
                      className="btn-sunset px-5 py-2.5 rounded-xl text-xs font-bold"
                    >
                      {busyId === s._id ? 'Evaluating...' : 'Submit Verification Answers'}
                    </button>
                  )}

                  {isReviewer && ['under-review', 'flagged'].includes(s.status) && (
                    <>
                      <button
                        disabled={busyId === s._id}
                        onClick={() => handleReview(s, 'rejected')}
                        className="px-4 py-2.5 rounded-xl text-xs font-bold bg-[#F0445E] text-white border-2 border-[#202020] inline-flex items-center gap-1.5"
                      >
                        <XCircle className="w-4 h-4" /> Decline Claim
                      </button>
                      <button
                        disabled={busyId === s._id}
                        onClick={() => handleReview(s, 'approved')}
                        className="px-5 py-2.5 rounded-xl text-xs font-bold bg-[#C7F464] text-[#202020] border-2 border-[#202020] shadow-brutalSm inline-flex items-center gap-1.5"
                      >
                        <CheckCircle2 className="w-4 h-4" /> Approve Ownership &amp; Unlock Handover
                      </button>
                    </>
                  )}
                </div>
              </GlassCard>
            );
          })}
        </div>
      )}
    </DashboardLayout>
  );
}
