import { Link } from 'react-router-dom';
import { BrandLogo } from '../ui/Primitives';
import { ShieldCheck, Sparkles, MapPin } from 'lucide-react';

export function Footer() {
  return (
    <footer className="border-t-2 border-[#E8DCCB] dark:border-[#3A322B] bg-white dark:bg-[#221E1A] py-14">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-4 gap-8">
        <div className="md:col-span-2 space-y-3">
          <BrandLogo />
          <p className="text-sm text-[#77716B] dark:text-[#B8AEA4] max-w-md leading-relaxed">
            RE:CLAIM AI pairs warm human-centered recovery workflows with multimodal scoring and a
            6-agent orchestration engine so lost belongings make it home safely.
          </p>
          <div className="flex flex-wrap gap-3 pt-2 text-xs font-semibold text-[#202020] dark:text-[#FFF4E5]">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#C7F464] text-[#202020] border border-[#202020]">
              <ShieldCheck className="w-3.5 h-3.5" /> PII Redacted
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFD6C2] text-[#202020] border border-[#202020]">
              <Sparkles className="w-3.5 h-3.5 text-[#FF6B35]" /> Dual-Mode AI
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFF4E5] text-[#202020] border border-[#202020]">
              <MapPin className="w-3.5 h-3.5 text-[#3155D9]" /> Leaflet Geo-Pinning
            </span>
          </div>
        </div>

        <div>
          <h4 className="font-display font-bold text-sm uppercase tracking-wider text-[#202020] dark:text-[#FFF4E5] mb-3">
            Platform
          </h4>
          <ul className="space-y-2 text-sm text-[#77716B] dark:text-[#B8AEA4]">
            <li><Link to="/explore" className="hover:text-[#FF6B35] font-medium">Explore Items</Link></li>
            <li><Link to="/how-it-works" className="hover:text-[#FF6B35] font-medium">How It Works</Link></li>
            <li><Link to="/ai-technology" className="hover:text-[#FF6B35] font-medium">AI Technology</Link></li>
            <li><Link to="/dashboard/report-lost" className="hover:text-[#FF6B35] font-medium">Report Lost Item</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="font-display font-bold text-sm uppercase tracking-wider text-[#202020] dark:text-[#FFF4E5] mb-3">
            Access
          </h4>
          <ul className="space-y-2 text-sm text-[#77716B] dark:text-[#B8AEA4]">
            <li><Link to="/auth?mode=login" className="hover:text-[#3155D9] font-medium">Login / Demo Accounts</Link></li>
            <li><Link to="/auth?mode=register" className="hover:text-[#3155D9] font-medium">Get Started</Link></li>
            <li><Link to="/dashboard" className="hover:text-[#3155D9] font-medium">Recovery Dashboard</Link></li>
            <li><Link to="/dashboard/matches" className="hover:text-[#3155D9] font-medium">AI Match Discovery</Link></li>
          </ul>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 mt-10 pt-6 border-t border-[#E8DCCB] dark:border-[#3A322B] flex flex-col sm:flex-row justify-between items-center gap-2 text-xs text-[#77716B] dark:text-[#B8AEA4]">
        <span>© {new Date().getFullYear()} RE:CLAIM AI — Sunset Editorial Edition.</span>
        <span>AI confidence identifies potential matches only and never replaces ownership verification.</span>
      </div>
    </footer>
  );
}
