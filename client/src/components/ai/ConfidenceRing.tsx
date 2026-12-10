import { motion } from 'framer-motion';

export function ConfidenceRing({
  score,
  level,
  size = 96,
}: {
  score: number;
  level: 'High' | 'Medium' | 'Low';
  size?: number;
}) {
  const stroke = size >= 90 ? 9 : 7;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.min(100, Math.max(0, score)) / 100) * circumference;

  // Sunset Editorial: Large orange circular confidence indicator (coral for low)
  const strokeColor = level === 'Low' ? '#F0445E' : '#FF6B35';

  return (
    <div
      className="relative inline-flex items-center justify-center rounded-full bg-[#FFF4E5] dark:bg-[#181512] p-1 border border-[#E8DCCB] dark:border-[#3A322B]"
      style={{ width: size + 8, height: size + 8 }}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="currentColor"
          strokeWidth={stroke}
          fill="transparent"
          className="text-[#E8DCCB] dark:text-[#3A322B]"
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={strokeColor}
          strokeWidth={stroke}
          strokeLinecap="round"
          fill="transparent"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 0.85, ease: 'easeOut' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span
          className={`font-display font-bold leading-none text-[#202020] dark:text-[#FFF4E5] ${
            size >= 90 ? 'text-2xl' : 'text-base'
          }`}
        >
          {score}%
        </span>
        <span
          className="text-[10px] font-bold uppercase tracking-wider mt-0.5"
          style={{ color: strokeColor }}
        >
          {level}
        </span>
      </div>
    </div>
  );
}

export function ScoreBreakdownBars({
  breakdown,
}: {
  breakdown: {
    imageSimilarity: number;
    descriptionSimilarity: number;
    attributeMatch: number;
    locationProximity: number;
    timeProximity: number;
  };
}) {
  const rows = [
    { label: 'Image Similarity (30%)', value: breakdown.imageSimilarity, color: 'bg-[#FF6B35]' },
    { label: 'Description Similarity (25%)', value: breakdown.descriptionSimilarity, color: 'bg-[#3155D9]' },
    { label: 'Attributes & Brand (20%)', value: breakdown.attributeMatch, color: 'bg-[#C7F464]' },
    { label: 'Location Proximity (15%)', value: breakdown.locationProximity, color: 'bg-[#F0445E]' },
    { label: 'Time Proximity (10%)', value: breakdown.timeProximity, color: 'bg-[#202020] dark:bg-[#FFD6C2]' },
  ];

  return (
    <div className="space-y-2.5">
      {rows.map((r) => (
        <div key={r.label}>
          <div className="flex justify-between text-xs mb-1">
            <span className="font-medium text-[#77716B] dark:text-[#B8AEA4]">{r.label}</span>
            <span className="font-mono font-bold text-[#202020] dark:text-[#FFF4E5]">{r.value}%</span>
          </div>
          <div className="h-2 rounded-full bg-[#FFF4E5] dark:bg-[#181512] border border-[#E8DCCB] dark:border-[#3A322B] overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${r.value}%` }}
              transition={{ duration: 0.65, ease: 'easeOut' }}
              className={`h-full rounded-full ${r.color}`}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
