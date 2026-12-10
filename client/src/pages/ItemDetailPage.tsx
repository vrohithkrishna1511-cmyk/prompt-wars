import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, MapPin, ShieldCheck, Sparkles, Tag } from 'lucide-react';
import { PublicNavbar } from '../components/layout/PublicNavbar';
import { GlassCard, SkeletonCard } from '../components/ui/Primitives';
import { CampusMap } from '../components/maps/CampusMap';
import { apiRequest } from '../lib/api';
import { formatDate } from '../lib/utils';
import type { ItemReport } from '../types';

export function ItemDetailPage() {
  const { type, id } = useParams<{ type: 'lost' | 'found'; id: string }>();
  const [item, setItem] = useState<ItemReport | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<{ item: ItemReport }>(`/api/items/${type}/${id}`)
      .then((res) => setItem(res.item))
      .catch(() => setItem(null))
      .finally(() => setLoading(false));
  }, [type, id]);

  return (
    <div className="min-h-screen flex flex-col bg-[#FFF4E5] dark:bg-[#181512]">
      <PublicNavbar />
      <main className="flex-1 max-w-5xl mx-auto w-full px-4 sm:px-6 py-10 space-y-6">
        <Link
          to="/explore"
          className="inline-flex items-center gap-1.5 text-sm font-bold text-[#3155D9] hover:underline"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Explore Items
        </Link>

        {loading ? (
          <SkeletonCard />
        ) : !item ? (
          <GlassCard className="p-8 text-center">Report not found.</GlassCard>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <GlassCard className="lg:col-span-7 overflow-hidden">
              <div className="h-72 bg-[#FFF4E5] border-b border-[#E8DCCB]">
                <img
                  src={item.images?.[0] || '/uploads/demo-macbook.svg'}
                  alt={item.title}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-6 space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-bold uppercase border border-[#202020] ${
                      type === 'lost' ? 'bg-[#F0445E] text-white' : 'bg-[#3155D9] text-white'
                    }`}
                  >
                    {type} report
                  </span>
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#FFD6C2] text-[#202020] border border-[#202020]">
                    {item.category}
                  </span>
                  <span className="px-3 py-1 rounded-full text-xs font-bold capitalize bg-[#C7F464] text-[#202020] border border-[#202020]">
                    {item.status}
                  </span>
                </div>

                <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#202020] dark:text-[#FFF4E5]">
                  {item.title}
                </h1>
                <p className="text-sm text-[#77716B] dark:text-[#B8AEA4] leading-relaxed">
                  {item.description}
                </p>

                <div className="grid grid-cols-2 gap-3 pt-2 text-xs">
                  <div className="p-3.5 rounded-xl bg-[#FFF4E5] dark:bg-[#181512] border border-[#E8DCCB] dark:border-[#3A322B]">
                    <span className="text-[#77716B] block">Brand</span>
                    <strong className="text-[#202020] dark:text-[#FFF4E5] text-sm">
                      {item.brand || 'Unspecified'}
                    </strong>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#FFF4E5] dark:bg-[#181512] border border-[#E8DCCB] dark:border-[#3A322B]">
                    <span className="text-[#77716B] block">Color</span>
                    <strong className="text-[#202020] dark:text-[#FFF4E5] text-sm">
                      {item.color || 'Unspecified'}
                    </strong>
                  </div>
                </div>

                {item.distinguishingFeatures && (
                  <div className="p-4 rounded-xl bg-[#FFD6C2]/50 dark:bg-[#35271E] border border-[#E8DCCB] text-xs">
                    <span className="font-bold text-[#202020] dark:text-[#FFF4E5] block mb-1">
                      Distinguishing Features
                    </span>
                    <p className="text-[#202020] dark:text-[#FFF4E5]">{item.distinguishingFeatures}</p>
                  </div>
                )}
              </div>
            </GlassCard>

            <div className="lg:col-span-5 space-y-5">
              <GlassCard className="p-5 space-y-3">
                <h3 className="font-display font-bold text-base text-[#202020] dark:text-[#FFF4E5] flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#FF6B35]" /> Location &amp; Timestamp
                </h3>
                <p className="text-sm font-bold text-[#202020] dark:text-[#FFF4E5]">
                  {item.location?.name} {item.location?.building ? `· ${item.location.building}` : ''}
                </p>
                <p className="text-xs text-[#77716B] flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-[#3155D9]" />{' '}
                  {formatDate(item.dateLost || item.dateFound)} · {item.approximateTime}
                </p>
                {item.storageLocation && (
                  <p className="text-xs font-bold px-3 py-1.5 rounded-lg bg-[#C7F464] text-[#202020] border border-[#202020] inline-block">
                    Stored at: {item.storageLocation}
                  </p>
                )}
                <CampusMap
                  pins={[
                    {
                      id: item._id,
                      title: item.title,
                      type: type === 'found' ? 'found' : 'lost',
                      lat: item.location.coordinates.lat,
                      lng: item.location.coordinates.lng,
                    },
                  ]}
                  center={item.location.coordinates}
                  height="200px"
                />
              </GlassCard>

              <GlassCard className="p-5 space-y-3">
                <h3 className="font-display font-bold text-base text-[#202020] dark:text-[#FFF4E5] flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#FF6B35]" /> AI Extracted Signals
                </h3>
                <p className="text-xs text-[#77716B] dark:text-[#B8AEA4]">
                  {item.aiAnalysis?.structuredSummary || 'Analyzed by Report & Image Agents.'}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {(item.aiAnalysis?.extractedAttributes || []).map((attr) => (
                    <span
                      key={attr}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FFF4E5] dark:bg-[#181512] border border-[#202020] text-[#202020] dark:text-[#FFF4E5] text-[11px] font-bold"
                    >
                      <Tag className="w-3 h-3 text-[#FF6B35]" /> {attr}
                    </span>
                  ))}
                </div>
                <div className="pt-2 flex items-center gap-2 text-[11px] text-[#77716B]">
                  <ShieldCheck className="w-4 h-4 text-[#3155D9]" />
                  Private verification details are hidden from public listings.
                </div>
                <Link
                  to="/dashboard/matches"
                  className="block w-full text-center btn-sunset py-3 rounded-xl text-xs font-bold mt-2"
                >
                  Check Potential AI Matches
                </Link>
              </GlassCard>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
