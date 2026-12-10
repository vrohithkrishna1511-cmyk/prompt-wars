import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, CheckCircle2, FolderKanban, MapPin, Truck } from 'lucide-react';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { EmptyState, GlassCard, SkeletonCard } from '../components/ui/Primitives';
import { RecoveryTimeline } from '../components/ai/RecoveryTimeline';
import { apiRequest } from '../lib/api';
import { formatDate } from '../lib/utils';
import type { ItemReport, RecoveryCase } from '../types';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export function MyReportsPage() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const [lostItems, setLostItems] = useState<ItemReport[]>([]);
  const [foundItems, setFoundItems] = useState<ItemReport[]>([]);
  const [cases, setCases] = useState<RecoveryCase[]>([]);
  const [loading, setLoading] = useState(true);
  const [pickupForm, setPickupForm] = useState<Record<string, { point: string; time: string }>>({});

  const loadAll = async () => {
    setLoading(true);
    try {
      const [mine, rec] = await Promise.all([
        apiRequest<{ lostItems: ItemReport[]; foundItems: ItemReport[] }>('/api/items/mine'),
        apiRequest<{ cases: RecoveryCase[] }>('/api/recovery'),
      ]);
      setLostItems(mine.lostItems || []);
      setFoundItems(mine.foundItems || []);
      setCases(rec.cases || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleSchedule = async (rc: RecoveryCase, e: React.FormEvent) => {
    e.preventDefault();
    const draft = pickupForm[rc._id] || {
      point: rc.collectionDetails?.pickupPoint || 'Central Security & Lost Property Desk',
      time: new Date(Date.now() + 86400000).toISOString().slice(0, 16),
    };

    try {
      const res = await apiRequest<{ recoveryCase: RecoveryCase }>(
        `/api/recovery/${rc._id}/schedule`,
        {
          method: 'POST',
          body: JSON.stringify({
            pickupPoint: draft.point,
            scheduledTime: draft.time,
          }),
        }
      );
      setCases((prev) => prev.map((c) => (c._id === rc._id ? res.recoveryCase : c)));
      addToast({ title: 'Collection scheduled!', variant: 'success' });
    } catch (err: any) {
      addToast({ title: 'Scheduling failed', description: err.message, variant: 'error' });
    }
  };

  const handleConfirmHandover = async (rc: RecoveryCase) => {
    try {
      const res = await apiRequest<{ recoveryCase: RecoveryCase; awaitingOtherParty: boolean }>(
        `/api/recovery/${rc._id}/confirm`,
        { method: 'POST' }
      );
      setCases((prev) => prev.map((c) => (c._id === rc._id ? res.recoveryCase : c)));
      addToast({
        title: res.awaitingOtherParty
          ? 'Your confirmation recorded — waiting for the other party'
          : 'Item Successfully Recovered!',
        variant: 'success',
      });
    } catch (err: any) {
      addToast({ title: 'Confirmation failed', description: err.message, variant: 'error' });
    }
  };

  return (
    <DashboardLayout
      title="My Reports & Recovery Tracker"
      subtitle="Manage submitted reports and track the 7-stage Recovery Coordinator workflow"
    >
      {loading ? (
        <SkeletonCard />
      ) : (
        <div className="space-y-8">
          <section className="space-y-4">
            <h2 className="font-display font-bold text-xl text-[#202020] dark:text-[#FFF4E5] flex items-center gap-2">
              <Truck className="w-5 h-5 text-[#FF6B35]" /> Recovery Workflows ({cases.length})
            </h2>

            {cases.length === 0 ? (
              <EmptyState
                icon={FolderKanban}
                title="No active recovery cases"
                description="Initiate Ownership Verification on any match in AI Matches to begin the 7-stage recovery workflow."
              />
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {cases.map((rc) => {
                  const isClaimant = rc.claimant?._id === user?._id;
                  const alreadyConfirmed = isClaimant
                    ? rc.confirmations?.claimantConfirmed
                    : rc.confirmations?.finderConfirmed;

                  return (
                    <GlassCard key={rc._id} className="p-6 space-y-5 border-2 border-[#202020] shadow-brutalSm">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <span
                            className={`px-3 py-0.5 rounded-full text-[11px] font-bold uppercase border border-[#202020] ${
                              rc.status === 'recovered'
                                ? 'bg-[#C7F464] text-[#202020]'
                                : 'bg-[#FF6B35] text-white'
                            }`}
                          >
                            {rc.status}
                          </span>
                          <h3 className="font-display font-bold text-lg text-[#202020] dark:text-[#FFF4E5] mt-2">
                            {rc.lostItem?.title}
                          </h3>
                          <p className="text-xs text-[#77716B] mt-0.5">
                            Handover Code:{' '}
                            <strong className="font-mono text-[#3155D9] dark:text-[#FF6B35]">
                              {rc.collectionDetails?.handoverCode}
                            </strong>
                          </p>
                        </div>
                      </div>

                      {rc.coordinatorSuggestion && (
                        <div className="p-3.5 rounded-xl bg-[#FFD6C2] border border-[#202020] text-xs text-[#202020]">
                          <strong>Recovery Coordinator Agent:</strong> {rc.coordinatorSuggestion}
                        </div>
                      )}

                      <RecoveryTimeline
                        currentStageIndex={rc.currentStageIndex}
                        stageHistory={rc.stageHistory}
                      />

                      {rc.status !== 'recovered' && (
                        <div className="pt-3 border-t border-[#E8DCCB] dark:border-[#3A322B] space-y-3">
                          {rc.currentStageIndex >= 4 && (
                            <form onSubmit={(e) => handleSchedule(rc, e)} className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              <input
                                type="text"
                                value={
                                  pickupForm[rc._id]?.point ??
                                  rc.collectionDetails?.pickupPoint ??
                                  ''
                                }
                                onChange={(e) =>
                                  setPickupForm((p) => ({
                                    ...p,
                                    [rc._id]: {
                                      point: e.target.value,
                                      time:
                                        p[rc._id]?.time ||
                                        new Date(Date.now() + 86400000).toISOString().slice(0, 16),
                                    },
                                  }))
                                }
                                placeholder="Safe pickup point"
                                className="px-3 py-2 rounded-xl bg-[#FFF4E5] dark:bg-[#181512] border border-[#E8DCCB] text-xs"
                              />
                              <button
                                type="submit"
                                className="btn-cobalt px-3 py-2 rounded-xl text-xs font-bold"
                              >
                                Schedule / Update Pickup
                              </button>
                            </form>
                          )}

                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="text-[#77716B] font-medium">
                              Confirmations: Claimant ({rc.confirmations?.claimantConfirmed ? '✓' : 'Pending'}) · Finder/Admin ({rc.confirmations?.finderConfirmed || rc.confirmations?.adminConfirmed ? '✓' : 'Pending'})
                            </span>
                            <button
                              disabled={alreadyConfirmed}
                              onClick={() => handleConfirmHandover(rc)}
                              className="btn-sunset px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              {alreadyConfirmed ? 'Confirmed' : 'Confirm Physical Handover'}
                            </button>
                          </div>
                        </div>
                      )}
                    </GlassCard>
                  );
                })}
              </div>
            )}
          </section>

          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <GlassCard className="p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-display font-bold text-base">My Lost Reports ({lostItems.length})</h3>
                <Link to="/dashboard/report-lost" className="text-xs font-bold text-[#FF6B35]">
                  + New Lost
                </Link>
              </div>
              {lostItems.length === 0 ? (
                <p className="text-xs text-[#77716B]">You have not reported any lost items.</p>
              ) : (
                lostItems.map((i) => (
                  <Link
                    key={i._id}
                    to={`/items/lost/${i._id}`}
                    className="block p-3.5 rounded-xl bg-[#FFF4E5] dark:bg-[#181512] border border-[#E8DCCB] hover:border-[#202020] transition-colors"
                  >
                    <div className="flex justify-between text-xs font-bold">
                      <span>{i.title}</span>
                      <span className="capitalize text-[#FF6B35]">{i.status}</span>
                    </div>
                    <p className="text-[11px] text-[#77716B] mt-1 flex items-center gap-3">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3" /> {i.location?.name}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3 h-3" /> {formatDate(i.dateLost)}
                      </span>
                    </p>
                  </Link>
                ))
              )}
            </GlassCard>

            <GlassCard className="p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-display font-bold text-base">My Found Submissions ({foundItems.length})</h3>
                <Link to="/dashboard/report-found" className="text-xs font-bold text-[#3155D9]">
                  + New Found
                </Link>
              </div>
              {foundItems.length === 0 ? (
                <p className="text-xs text-[#77716B]">You have not logged any found items.</p>
              ) : (
                foundItems.map((i) => (
                  <Link
                    key={i._id}
                    to={`/items/found/${i._id}`}
                    className="block p-3.5 rounded-xl bg-[#FFF4E5] dark:bg-[#181512] border border-[#E8DCCB] hover:border-[#202020] transition-colors"
                  >
                    <div className="flex justify-between text-xs font-bold">
                      <span>{i.title}</span>
                      <span className="capitalize text-[#3155D9]">{i.status}</span>
                    </div>
                    <p className="text-[11px] text-[#77716B] mt-1 flex items-center gap-3">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3" /> {i.location?.name}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3 h-3" /> {formatDate(i.dateFound)}
                      </span>
                    </p>
                  </Link>
                ))
              )}
            </GlassCard>
          </section>
        </div>
      )}
    </DashboardLayout>
  );
}
