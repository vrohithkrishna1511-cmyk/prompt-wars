import { Link } from 'react-router-dom';
import {
  Bot,
  CheckCircle2,
  Cpu,
  Eye,
  KeyRound,
  Layers,
  ShieldCheck,
  Sparkles,
  ArrowRight,
} from 'lucide-react';
import { PublicNavbar } from '../components/layout/PublicNavbar';
import { Footer } from '../components/layout/Footer';
import { GlassCard } from '../components/ui/Primitives';

export function HowItWorksPage() {
  const timeline = [
    {
      step: '1. Structured Multimodal Reporting',
      desc: 'Owners or finders upload photos, pin coordinates on Leaflet/OpenStreetMap, and optionally attach private distinguishing cues (lock-screen wallpaper, hidden engravings, inside pocket contents).',
      icon: Layers,
      accent: 'bg-[#FF6B35] text-white',
    },
    {
      step: '2. Report & Image Analysis Agents',
      desc: 'Backend agents normalize brand, color, category, and visual signatures. Sensitive PII in identity cards or descriptions is automatically redacted before public display.',
      icon: Eye,
      accent: 'bg-[#3155D9] text-white',
    },
    {
      step: '3. Weighted AI Matchmaking',
      desc: 'Candidate pairs are scored across Image (30%), Description (25%), Attributes (20%), Geo-Distance (15%), and Timestamp Delta (10%). Clear reasons and differences are explained transparently.',
      icon: Sparkles,
      accent: 'bg-[#F0445E] text-white',
    },
    {
      step: '4. Zero-Leak Ownership Verification & Handover',
      desc: 'Verification Agent creates private questions never exposing reference answers. Once approved by an authorized finder or administrator, the Recovery Coordinator tracks scheduled collection and dual confirmation.',
      icon: KeyRound,
      accent: 'bg-[#C7F464] text-[#202020]',
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#FFF4E5] dark:bg-[#181512]">
      <PublicNavbar />
      <main className="flex-1 max-w-5xl mx-auto px-4 sm:px-6 py-14 space-y-10">
        <div className="text-center max-w-2xl mx-auto">
          <span className="inline-block px-3 py-1 rounded-full bg-[#FFD6C2] text-[#202020] border border-[#202020] text-xs font-bold uppercase tracking-wider">
            Workflow Blueprint
          </span>
          <h1 className="font-display font-bold text-4xl sm:text-5xl text-[#202020] dark:text-[#FFF4E5] mt-3">
            How RE:CLAIM AI Brings Belongings Home
          </h1>
          <p className="text-sm sm:text-base text-[#77716B] dark:text-[#B8AEA4] mt-3">
            Every match is treated as a hypothesis — never proof of ownership — until private
            characteristics and authorized human review confirm the rightful owner.
          </p>
        </div>

        <div className="space-y-4">
          {timeline.map((item) => {
            const Icon = item.icon;
            return (
              <GlassCard key={item.step} hover className="p-6 flex flex-col sm:flex-row gap-4 items-start">
                <div className={`w-12 h-12 rounded-2xl border-2 border-[#202020] flex items-center justify-center shrink-0 ${item.accent}`}>
                  <Icon className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-display font-bold text-xl text-[#202020] dark:text-[#FFF4E5]">
                    {item.step}
                  </h3>
                  <p className="text-sm text-[#77716B] dark:text-[#B8AEA4] mt-1.5 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              </GlassCard>
            );
          })}
        </div>

        <div className="flex flex-wrap justify-center gap-4">
          <Link to="/dashboard/report-lost" className="btn-sunset px-6 py-3.5 rounded-2xl text-sm font-bold inline-flex items-center gap-2">
            Report Lost Item <ArrowRight className="w-4 h-4" />
          </Link>
          <Link to="/auth?mode=login" className="btn-outline-ink px-6 py-3.5 rounded-2xl text-sm font-bold">
            Try Demo Accounts
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}

export function AiTechnologyPage() {
  const weights = [
    { name: 'Image & Visual Similarity', weight: '30%', desc: 'Gemini multimodal image analysis or deterministic visual descriptor signature comparison.', badge: 'bg-[#FF6B35] text-white' },
    { name: 'Textual Description Similarity', weight: '25%', desc: 'Token cosine similarity and semantic feature alignment across item narratives.', badge: 'bg-[#3155D9] text-white' },
    { name: 'Category, Brand & Attributes', weight: '20%', desc: 'Exact category gating plus brand, color profile, and distinguishing feature overlap.', badge: 'bg-[#C7F464] text-[#202020]' },
    { name: 'Geographical Proximity', weight: '15%', desc: 'Haversine distance in meters between pinned OpenStreetMap coordinates and building names.', badge: 'bg-[#F0445E] text-white' },
    { name: 'Temporal Proximity', weight: '10%', desc: 'Evaluates lost-to-found elapsed hours and flags anomalous negative time gaps.', badge: 'bg-[#202020] text-white' },
  ];

  const agents = [
    { name: 'Report Analysis Agent', color: 'bg-[#FF6B35] text-white' },
    { name: 'Image Analysis Agent', color: 'bg-[#3155D9] text-white' },
    { name: 'Matchmaking Agent', color: 'bg-[#F0445E] text-white' },
    { name: 'Verification Agent', color: 'bg-[#C7F464] text-[#202020]' },
    { name: 'Notification Agent', color: 'bg-[#202020] text-[#FFF4E5]' },
    { name: 'Recovery Coordinator Agent', color: 'bg-[#FFD6C2] text-[#202020]' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#FFF4E5] dark:bg-[#181512]">
      <PublicNavbar />
      <main className="flex-1 max-w-6xl mx-auto px-4 sm:px-6 py-14 space-y-12">
        <div className="max-w-3xl">
          <span className="inline-block px-3 py-1 rounded-full bg-[#C7F464] text-[#202020] border border-[#202020] text-xs font-bold uppercase tracking-wider">
            Agentic Architecture &amp; Scoring
          </span>
          <h1 className="font-display font-bold text-4xl sm:text-5xl text-[#202020] dark:text-[#FFF4E5] mt-3">
            Transparent Multi-Signal Matching &amp; Dual-Mode AI
          </h1>
          <p className="text-sm sm:text-base text-[#77716B] dark:text-[#B8AEA4] mt-3">
            RE:CLAIM AI supports Google Gemini multimodal inference when configured, and seamlessly
            runs a deterministic scoring &amp; verification fallback engine whenever an API key is absent.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <GlassCard className="lg:col-span-7 p-6 space-y-4">
            <h2 className="font-display font-bold text-xl text-[#202020] dark:text-[#FFF4E5] flex items-center gap-2">
              <Cpu className="w-5 h-5 text-[#FF6B35]" /> Weighted Match Scoring Formula
            </h2>
            <div className="space-y-3">
              {weights.map((w) => (
                <div key={w.name} className="p-4 rounded-xl bg-[#FFF4E5] dark:bg-[#181512] border border-[#E8DCCB] dark:border-[#3A322B] flex items-start justify-between gap-4">
                  <div>
                    <p className="text-sm font-bold text-[#202020] dark:text-[#FFF4E5]">{w.name}</p>
                    <p className="text-xs text-[#77716B] dark:text-[#B8AEA4] mt-0.5">{w.desc}</p>
                  </div>
                  <span className={`font-mono font-bold text-sm px-3 py-1 rounded-full border border-[#202020] shrink-0 ${w.badge}`}>
                    {w.weight}
                  </span>
                </div>
              ))}
            </div>
          </GlassCard>

          <GlassCard className="lg:col-span-5 p-6 space-y-4">
            <h2 className="font-display font-bold text-xl text-[#202020] dark:text-[#FFF4E5] flex items-center gap-2">
              <Bot className="w-5 h-5 text-[#3155D9]" /> 6 Coordinated Agents
            </h2>
            <div className="space-y-2.5">
              {agents.map((a) => (
                <div key={a.name} className={`p-3 rounded-xl border-2 border-[#202020] flex items-center justify-between ${a.color}`}>
                  <span className="text-sm font-bold">{a.name}</span>
                  <CheckCircle2 className="w-4 h-4" />
                </div>
              ))}
            </div>
            <div className="p-4 rounded-xl bg-[#C7F464] border-2 border-[#202020] text-xs text-[#202020] flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                <strong>Safeguard Guarantee:</strong> Every match record explicitly separates AI
                confidence from legal proof of ownership.
              </span>
            </div>
          </GlassCard>
        </div>
      </main>
      <Footer />
    </div>
  );
}
