import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Backpack,
  Bot,
  CheckCircle2,
  CreditCard,
  Eye,
  Headphones,
  Lock,
  MapPin,
  Quote,
  Radar,
  ShieldCheck,
  Wallet,
  Zap,
} from 'lucide-react';
import { PublicNavbar } from '../components/layout/PublicNavbar';
import { Footer } from '../components/layout/Footer';
import { AnimatedCounter, GlassCard } from '../components/ui/Primitives';
import { apiRequest } from '../lib/api';

export function LandingPage() {
  const [stats, setStats] = useState({
    totalLost: 10,
    totalFound: 10,
    potentialMatches: 8,
    recoveredItems: 1,
  });

  useEffect(() => {
    apiRequest<{ totals: typeof stats }>('/api/items/stats')
      .then((res) => {
        if (res.totals) setStats(res.totals);
      })
      .catch(() => {});
  }, []);

  const features = [
    {
      icon: Eye,
      title: 'Multimodal Visual Matching',
      desc: 'Compares item photography, color profiles, silhouettes, and wear marks across Gemini vision or deterministic descriptors.',
      pill: 'bg-[#FF6B35] text-white',
    },
    {
      icon: MapPin,
      title: 'Geo-Temporal Proximity',
      desc: 'Measures Haversine distance across campus zones and report timestamps so nearby, same-day matches rise to the top.',
      pill: 'bg-[#3155D9] text-white',
    },
    {
      icon: Lock,
      title: 'Zero-Leak Ownership Verification',
      desc: 'Verification Agent creates private challenges from hidden item notes without ever exposing reference answers.',
      pill: 'bg-[#C7F464] text-[#202020]',
    },
    {
      icon: Bot,
      title: '6-Agent Operations Room',
      desc: 'Analysis, Image, Matchmaking, Verification, Notification, and Recovery Coordinator agents work in lockstep.',
      pill: 'bg-[#F0445E] text-white',
    },
    {
      icon: ShieldCheck,
      title: 'Identity & PII Redaction',
      desc: 'Masks personal emails, phone numbers, and ID card serials automatically while supporting anonymous submissions.',
      pill: 'bg-[#202020] text-[#FFF4E5]',
    },
    {
      icon: Zap,
      title: '7-Stage Handover Tracker',
      desc: 'Coordinates safe pickup spots, handover codes, and dual-party confirmation from claim to final return.',
      pill: 'bg-[#FFD6C2] text-[#202020]',
    },
  ];

  const steps = [
    {
      num: '01',
      title: 'Report Lost or Found',
      desc: 'Snap photos, pin the Leaflet campus map, and add a private verification detail only the owner would know.',
      bg: 'bg-white dark:bg-[#221E1A]',
      badge: 'bg-[#FF6B35] text-white',
    },
    {
      num: '02',
      title: 'Weighted AI Scoring',
      desc: 'Agents score Image (30%), Description (25%), Attributes (20%), Location (15%), and Time (10%) transparently.',
      bg: 'bg-[#FFD6C2] dark:bg-[#35271E]',
      badge: 'bg-[#202020] text-[#FFF4E5]',
    },
    {
      num: '03',
      title: 'Private Verification',
      desc: 'Claimant answers tailored hidden-detail questions; authorized finder or admin confirms before handover.',
      bg: 'bg-white dark:bg-[#221E1A]',
      badge: 'bg-[#3155D9] text-white',
    },
    {
      num: '04',
      title: 'Confirmed Return',
      desc: 'Recovery Coordinator schedules pickup at a safe campus desk and closes the case upon dual confirmation.',
      bg: 'bg-[#C7F464] dark:bg-[#2E381A]',
      badge: 'bg-[#202020] text-[#C7F464]',
    },
  ];

  const testimonials = [
    {
      quote:
        'Left my MacBook on Level 3 of the Science Library. RE:CLAIM AI flagged a 93% match before I even got back to my dorm.',
      author: 'Aarav Mehta',
      role: 'CS Undergraduate',
      tag: '93% Match Recovered',
    },
    {
      quote:
        'Anonymous reporting and automatic ID redaction let me log found campus badges and wallets without exposing my personal number.',
      author: 'Elena Vance',
      role: 'Library Volunteer',
      tag: 'Verified Finder',
    },
    {
      quote:
        'The operations control room and verification queue turned chaotic lost-property emails into a crisp, auditable pipeline.',
      author: 'Marcus Sterling',
      role: 'Operations Administrator',
      tag: 'Admin Desk',
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#FFF4E5] dark:bg-[#181512]">
      <PublicNavbar />

      {/* HERO SECTION */}
      <section className="relative overflow-hidden pt-10 pb-20 lg:pt-16 lg:pb-24">
        {/* Subtle organic editorial shapes */}
        <div className="pointer-events-none absolute -top-24 -right-24 w-[420px] h-[420px] rounded-[46%_54%_62%_38%/45%_39%_61%_55%] bg-[#FFD6C2] dark:bg-[#35271E] opacity-75" />
        <div className="pointer-events-none absolute bottom-4 -left-20 w-72 h-72 rounded-[60%_40%_30%_70%/60%_30%_70%_40%] bg-[#C7F464]/45 dark:bg-[#C7F464]/15" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center relative">
          {/* Left Typography & CTAs */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="lg:col-span-6 space-y-6"
          >
            {/* Animated "AI MATCHING IS LIVE" Pill */}
            <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-white dark:bg-[#221E1A] border-2 border-[#202020] dark:border-[#E8DCCB] shadow-brutalSm">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#F0445E] opacity-80" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#FF6B35]" />
              </span>
              <span className="font-mono text-xs font-bold tracking-wider uppercase text-[#202020] dark:text-[#FFF4E5]">
                AI MATCHING IS LIVE
              </span>
              <span className="px-2 py-0.5 rounded-full bg-[#C7F464] text-[#202020] text-[10px] font-bold">
                6 AGENTS
              </span>
            </div>

            <h1 className="font-display font-bold text-5xl sm:text-6xl lg:text-[72px] leading-[0.98] tracking-tight text-[#202020] dark:text-[#FFF4E5]">
              LOST IT?
              <br />
              <span className="text-[#FF6B35]">LET&apos;S FIND IT.</span>
            </h1>

            <p className="text-base sm:text-lg text-[#77716B] dark:text-[#B8AEA4] max-w-xl leading-relaxed font-medium">
              Your belongings deserve a way home. Let intelligent AI connect lost items with the
              people searching for them.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to="/dashboard/report-lost"
                className="btn-sunset px-7 py-4 rounded-2xl font-display font-bold text-base inline-flex items-center gap-2"
              >
                Report Lost Item <ArrowRight className="w-5 h-5" />
              </Link>
              <Link
                to="/dashboard/report-found"
                className="btn-outline-ink px-7 py-4 rounded-2xl font-display font-bold text-base inline-flex items-center gap-2"
              >
                <Radar className="w-5 h-5 text-[#3155D9]" /> I Found Something
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-5 pt-2 text-xs font-semibold text-[#202020] dark:text-[#FFF4E5]">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#FF6B35]" /> Weighted 5-signal matching
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#3155D9]" /> Zero-leak ownership check
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#F0445E]" /> Instant demo accounts
              </span>
            </div>
          </motion.div>

          {/* Right Side Composition: Floating, Rotated, Overlapping Item Cards */}
          <div className="lg:col-span-6 relative min-h-[430px] sm:min-h-[470px] flex items-center justify-center">
            {/* Playful background organic block */}
            <div className="absolute w-72 h-72 sm:w-96 sm:h-96 rounded-[42%_58%_53%_47%/44%_56%_44%_56%] bg-[#FFD6C2] dark:bg-[#35271E] border-2 border-[#202020] dark:border-[#E8DCCB]" />

            <div className="relative z-10 grid grid-cols-2 gap-4 sm:gap-5 w-full max-w-lg">
              {/* Card 1: Wallet */}
              <motion.div
                animate={{ y: [0, -7, 0] }}
                transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
                whileHover={{ rotate: 0, scale: 1.03 }}
                className="-rotate-3 bg-white dark:bg-[#221E1A] rounded-2xl p-4 border-2 border-[#202020] dark:border-[#E8DCCB] shadow-brutal"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="w-10 h-10 rounded-xl bg-[#FF6B35] border-2 border-[#202020] flex items-center justify-center text-white">
                    <Wallet className="w-5 h-5" />
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#C7F464] text-[#202020] border border-[#202020]">
                    89% MATCH
                  </span>
                </div>
                <p className="font-display font-bold text-base text-[#202020] dark:text-[#FFF4E5]">
                  Wallet
                </p>
                <p className="text-xs text-[#77716B] dark:text-[#B8AEA4] mt-0.5">
                  Bellroy Leather · Student Union
                </p>
              </motion.div>

              {/* Card 2: Headphones */}
              <motion.div
                animate={{ y: [0, 8, 0] }}
                transition={{ duration: 5, delay: 0.4, repeat: Infinity, ease: 'easeInOut' }}
                whileHover={{ rotate: 0, scale: 1.03 }}
                className="rotate-2 translate-y-4 bg-[#FFD6C2] dark:bg-[#35271E] rounded-2xl p-4 border-2 border-[#202020] dark:border-[#E8DCCB] shadow-brutal"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="w-10 h-10 rounded-xl bg-[#3155D9] border-2 border-[#202020] flex items-center justify-center text-white">
                    <Headphones className="w-5 h-5" />
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-white text-[#202020] border border-[#202020]">
                    FOUND
                  </span>
                </div>
                <p className="font-display font-bold text-base text-[#202020] dark:text-[#FFF4E5]">
                  Headphones
                </p>
                <p className="text-xs text-[#202020]/75 dark:text-[#B8AEA4] mt-0.5">
                  Sony WH-1000XM5 · Cafe Booth 4
                </p>
              </motion.div>

              {/* Card 3: Student ID */}
              <motion.div
                animate={{ y: [0, 6, 0] }}
                transition={{ duration: 4.8, delay: 0.8, repeat: Infinity, ease: 'easeInOut' }}
                whileHover={{ rotate: 0, scale: 1.03 }}
                className="-rotate-2 -translate-y-2 bg-[#C7F464] rounded-2xl p-4 border-2 border-[#202020] shadow-brutal text-[#202020]"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="w-10 h-10 rounded-xl bg-[#202020] flex items-center justify-center text-[#C7F464]">
                    <CreditCard className="w-5 h-5" />
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#202020] text-white">
                    RECOVERED
                  </span>
                </div>
                <p className="font-display font-bold text-base">Student ID</p>
                <p className="text-xs text-[#202020]/80 mt-0.5">
                  PII Redacted · Medical Pavilion
                </p>
              </motion.div>

              {/* Card 4: Backpack */}
              <motion.div
                animate={{ y: [0, -6, 0] }}
                transition={{ duration: 4.3, delay: 0.2, repeat: Infinity, ease: 'easeInOut' }}
                whileHover={{ rotate: 0, scale: 1.03 }}
                className="rotate-3 translate-y-3 bg-white dark:bg-[#221E1A] rounded-2xl p-4 border-2 border-[#202020] dark:border-[#E8DCCB] shadow-brutal"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="w-10 h-10 rounded-xl bg-[#F0445E] border-2 border-[#202020] flex items-center justify-center text-white">
                    <Backpack className="w-5 h-5" />
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#FF6B35] text-white border border-[#202020]">
                    91% MATCH
                  </span>
                </div>
                <p className="font-display font-bold text-base text-[#202020] dark:text-[#FFF4E5]">
                  Backpack
                </p>
                <p className="text-xs text-[#77716B] dark:text-[#B8AEA4] mt-0.5">
                  Peak Design 20L · Engineering Quad
                </p>
              </motion.div>
            </div>
          </div>
        </div>
      </section>

      {/* COLOR-BLOCKED STATS STRIP */}
      <section className="py-10 border-y-2 border-[#202020] dark:border-[#3A322B] bg-white dark:bg-[#221E1A]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Active Lost Reports', value: stats.totalLost, bg: 'bg-[#FF6B35] text-white' },
            { label: 'Found Submissions', value: stats.totalFound, bg: 'bg-[#F0445E] text-white' },
            { label: 'Potential AI Matches', value: stats.potentialMatches, bg: 'bg-[#C7F464] text-[#202020]' },
            { label: 'Top Confidence Score', value: 95, suffix: '%', bg: 'bg-[#3155D9] text-white' },
          ].map((s) => (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className={`rounded-2xl p-5 border-2 border-[#202020] shadow-brutalSm ${s.bg}`}
            >
              <p className="font-display font-bold text-4xl sm:text-5xl tracking-tight">
                <AnimatedCounter value={s.value} suffix={s.suffix || ''} />
              </p>
              <p className="text-xs sm:text-sm font-semibold mt-1 opacity-90">{s.label}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
            <div>
              <span className="inline-block px-3 py-1 rounded-full bg-[#FFD6C2] text-[#202020] border border-[#202020] text-xs font-bold uppercase tracking-wider">
                Editorial Workflow
              </span>
              <h2 className="font-display font-bold text-3xl sm:text-5xl text-[#202020] dark:text-[#FFF4E5] mt-3">
                Four steps from lost to recovered.
              </h2>
            </div>
            <Link
              to="/how-it-works"
              className="text-sm font-bold text-[#3155D9] inline-flex items-center gap-1.5 hover:underline"
            >
              Read full blueprint <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {steps.map((s, idx) => (
              <motion.div
                key={s.num}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.06 }}
                viewport={{ once: true }}
                className={`rounded-2xl p-6 border-2 border-[#202020] dark:border-[#E8DCCB] shadow-brutalSm ${s.bg} flex flex-col justify-between`}
              >
                <div>
                  <span className={`inline-block font-mono text-xs font-bold px-3 py-1 rounded-full ${s.badge}`}>
                    STEP {s.num}
                  </span>
                  <h3 className="font-display font-bold text-xl text-[#202020] dark:text-[#FFF4E5] mt-4">
                    {s.title}
                  </h3>
                  <p className="text-sm text-[#77716B] dark:text-[#B8AEA4] mt-2 leading-relaxed">
                    {s.desc}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section className="py-20 bg-white dark:bg-[#221E1A] border-y-2 border-[#E8DCCB] dark:border-[#3A322B]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="max-w-2xl mb-12">
            <span className="inline-block px-3 py-1 rounded-full bg-[#C7F464] text-[#202020] border border-[#202020] text-xs font-bold uppercase tracking-wider">
              Built Different
            </span>
            <h2 className="font-display font-bold text-3xl sm:text-5xl text-[#202020] dark:text-[#FFF4E5] mt-3">
              Intelligence you can verify.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {features.map((f) => {
              const Icon = f.icon;
              return (
                <GlassCard key={f.title} hover className="p-6 bg-[#FFF4E5] dark:bg-[#181512]">
                  <div className={`w-12 h-12 rounded-2xl border-2 border-[#202020] flex items-center justify-center mb-4 ${f.pill}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-display font-bold text-xl text-[#202020] dark:text-[#FFF4E5]">
                    {f.title}
                  </h3>
                  <p className="text-sm text-[#77716B] dark:text-[#B8AEA4] mt-2 leading-relaxed">
                    {f.desc}
                  </p>
                </GlassCard>
              );
            })}
          </div>
        </div>
      </section>

      {/* TESTIMONIALS & BOTTOM CTA */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <h2 className="font-display font-bold text-3xl sm:text-4xl text-[#202020] dark:text-[#FFF4E5] mb-10">
            Stories from across campus
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {testimonials.map((t) => (
              <GlassCard key={t.author} hover className="p-6 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <Quote className="w-6 h-6 text-[#FF6B35]" />
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#FFD6C2] text-[#202020] border border-[#202020]">
                      {t.tag}
                    </span>
                  </div>
                  <p className="text-sm text-[#202020] dark:text-[#FFF4E5] leading-relaxed font-medium">
                    &ldquo;{t.quote}&rdquo;
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-[#E8DCCB] dark:border-[#3A322B]">
                  <p className="font-display font-bold text-sm text-[#202020] dark:text-[#FFF4E5]">
                    {t.author}
                  </p>
                  <p className="text-xs text-[#77716B] dark:text-[#B8AEA4]">{t.role}</p>
                </div>
              </GlassCard>
            ))}
          </div>

          <div className="mt-14 rounded-3xl p-8 sm:p-12 bg-[#FF6B35] border-2 border-[#202020] shadow-brutal text-white flex flex-col md:flex-row items-center justify-between gap-6">
            <div>
              <span className="inline-block px-3 py-1 rounded-full bg-[#C7F464] text-[#202020] border border-[#202020] text-xs font-bold uppercase mb-3">
                Ready in 10 Seconds
              </span>
              <h3 className="font-display font-bold text-3xl sm:text-4xl leading-tight">
                Try live AI matching &amp; verification now.
              </h3>
              <p className="text-sm text-white/90 mt-2 max-w-xl">
                Browse 20 preloaded lost &amp; found items or jump straight in with our one-click Student, Finder, and Admin demo accounts.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Link
                to="/explore"
                className="px-6 py-3.5 rounded-2xl text-sm font-bold bg-white text-[#202020] border-2 border-[#202020] shadow-brutalSm hover:bg-[#FFF4E5]"
              >
                Explore Items
              </Link>
              <Link
                to="/auth?mode=login"
                className="px-6 py-3.5 rounded-2xl text-sm font-bold bg-[#202020] text-[#C7F464] border-2 border-[#202020] shadow-brutalSm hover:bg-[#3155D9] hover:text-white transition-colors"
              >
                Launch Demo
              </Link>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
