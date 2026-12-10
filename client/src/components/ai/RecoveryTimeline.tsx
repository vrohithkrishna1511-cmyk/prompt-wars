import { Check, Clock, Sparkles } from 'lucide-react';

export const RECOVERY_STAGES = [
  'Report Submitted',
  'AI Analysis Completed',
  'Potential Match Found',
  'Ownership Verification',
  'Finder Confirmation',
  'Collection Scheduled',
  'Item Successfully Recovered',
];

export function RecoveryTimeline({
  currentStageIndex,
  stageHistory = [],
}: {
  currentStageIndex: number;
  stageHistory?: { stage: string; completedAt: string; actor: string; note: string }[];
}) {
  const historyMap = new Map(stageHistory.map((h) => [h.stage, h]));

  return (
    <div className="space-y-3">
      {RECOVERY_STAGES.map((stage, idx) => {
        const done = idx < currentStageIndex || (idx === 6 && currentStageIndex === 6);
        const active = idx === currentStageIndex && currentStageIndex < 6;
        const entry = historyMap.get(stage);

        return (
          <div key={stage} className="flex items-start gap-3">
            <div className="flex flex-col items-center">
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-colors ${
                  done
                    ? 'bg-[#C7F464] border-[#202020] text-[#202020]'
                    : active
                    ? 'bg-[#FF6B35] border-[#202020] text-white ring-4 ring-[#FFD6C2]'
                    : 'bg-[#FFF4E5] dark:bg-[#221E1A] border-[#E8DCCB] dark:border-[#3A322B] text-[#77716B]'
                }`}
              >
                {done ? (
                  <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                ) : active ? (
                  <Sparkles className="w-3.5 h-3.5 animate-pulse" />
                ) : (
                  <Clock className="w-3.5 h-3.5" />
                )}
              </div>
              {idx < RECOVERY_STAGES.length - 1 && (
                <div
                  className={`w-0.5 h-6 mt-1 ${
                    done ? 'bg-[#202020] dark:bg-[#C7F464]' : 'bg-[#E8DCCB] dark:bg-[#3A322B]'
                  }`}
                />
              )}
            </div>
            <div className="flex-1 pb-1">
              <div className="flex items-center justify-between gap-2">
                <p
                  className={`text-sm font-bold ${
                    done || active
                      ? 'text-[#202020] dark:text-[#FFF4E5]'
                      : 'text-[#77716B] opacity-75'
                  }`}
                >
                  {idx + 1}. {stage}
                </p>
                {entry?.completedAt && (
                  <span className="text-[11px] font-mono text-[#77716B]">
                    {new Date(entry.completedAt).toLocaleDateString()}
                  </span>
                )}
              </div>
              {entry?.note && (
                <p className="text-xs text-[#77716B] dark:text-[#B8AEA4] mt-0.5">
                  {entry.note} {entry.actor ? `— ${entry.actor}` : ''}
                </p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
