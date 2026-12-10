import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Compass } from 'lucide-react';

export function BrandLogo({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const iconSize = size === 'sm' ? 'w-8 h-8' : size === 'lg' ? 'w-11 h-11' : 'w-9 h-9';
  const textSize = size === 'sm' ? 'text-base' : size === 'lg' ? 'text-2xl' : 'text-lg';
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={`${iconSize} rounded-xl bg-[#FF6B35] border-2 border-[#202020] shadow-brutalSm flex items-center justify-center relative`}
      >
        <Compass className="w-4 h-4 text-white stroke-[2.4]" />
        <span className="absolute -bottom-1 -right-1 w-3 h-3 rounded-full bg-[#C7F464] border-2 border-[#202020]" />
      </div>
      <div className="flex flex-col leading-none">
        <span className={`font-display font-bold tracking-tight text-[#202020] dark:text-[#FFF4E5] ${textSize}`}>
          RE:<span className="text-[#FF6B35]">CLAIM</span> AI
        </span>
        {size !== 'sm' && (
          <span className="text-[10px] uppercase tracking-[0.16em] text-[#77716B] dark:text-[#B8AEA4] font-semibold mt-0.5">
            Recovery Studio
          </span>
        )}
      </div>
    </div>
  );
}

export function GlassCard({
  children,
  className = '',
  hover = false,
}: {
  children: React.ReactNode;
  className?: string;
  hover?: boolean;
}) {
  return (
    <div
      className={`editorial-card rounded-2xl ${hover ? 'editorial-card-hover' : ''} ${className}`}
    >
      {children}
    </div>
  );
}

export function SkeletonCard() {
  return (
    <div className="editorial-card rounded-2xl p-5 animate-pulse space-y-3">
      <div className="h-36 rounded-xl bg-[#FFF4E5] dark:bg-[#2E2823]" />
      <div className="h-4 w-2/3 rounded bg-[#E8DCCB] dark:bg-[#3A322B]" />
      <div className="h-3 w-1/2 rounded bg-[#E8DCCB] dark:bg-[#3A322B]" />
      <div className="flex gap-2 pt-2">
        <div className="h-6 w-16 rounded-full bg-[#FFD6C2] dark:bg-[#3A322B]" />
        <div className="h-6 w-20 rounded-full bg-[#E8DCCB] dark:bg-[#3A322B]" />
      </div>
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <GlassCard className="p-10 text-center flex flex-col items-center justify-center max-w-lg mx-auto">
      <div className="w-14 h-14 rounded-2xl bg-[#FFD6C2] border-2 border-[#202020] shadow-brutalSm flex items-center justify-center mb-4">
        <Icon className="w-7 h-7 text-[#FF6B35]" />
      </div>
      <h3 className="text-xl font-display font-bold text-[#202020] dark:text-[#FFF4E5]">{title}</h3>
      <p className="text-sm text-[#77716B] dark:text-[#B8AEA4] mt-1.5 leading-relaxed">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </GlassCard>
  );
}

export function AnimatedCounter({ value, suffix = '' }: { value: number; suffix?: string }) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    let start = 0;
    const duration = 650;
    const stepTime = 20;
    const steps = Math.max(1, duration / stepTime);
    const inc = value / steps;

    const timer = setInterval(() => {
      start += inc;
      if (start >= value) {
        setDisplay(value);
        clearInterval(timer);
      } else {
        setDisplay(Math.round(start));
      }
    }, stepTime);

    return () => clearInterval(timer);
  }, [value]);

  return (
    <motion.span initial={{ opacity: 0.6 }} animate={{ opacity: 1 }}>
      {display}
      {suffix}
    </motion.span>
  );
}
