import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, MapPin, Calendar, Filter, ArrowUpDown, Sparkles } from 'lucide-react';
import { PublicNavbar } from '../components/layout/PublicNavbar';
import { Footer } from '../components/layout/Footer';
import { GlassCard, SkeletonCard, EmptyState } from '../components/ui/Primitives';
import { apiRequest } from '../lib/api';
import { formatDate } from '../lib/utils';
import { ITEM_CATEGORIES, type ItemReport } from '../types';

export function ExploreItemsPage({ embedded = false }: { embedded?: boolean }) {
  const [items, setItems] = useState<ItemReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [type, setType] = useState<'all' | 'lost' | 'found'>('all');
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [locationFilter, setLocationFilter] = useState('');
  const [sort, setSort] = useState<'newest' | 'oldest'>('newest');

  const fetchItems = async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        type,
        category,
        search,
        location: locationFilter,
        sort,
      });
      const res = await apiRequest<{ items: ItemReport[] }>(`/api/items/browse?${qs.toString()}`);
      setItems(res.items || []);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchItems();
  }, [type, category, sort]);

  const cardAccentVariants = [
    'bg-white dark:bg-[#221E1A]',
    'bg-[#FFF4E5] dark:bg-[#221E1A]',
    'bg-[#FFD6C2]/35 dark:bg-[#261E19]',
  ];

  const content = (
    <div className={embedded ? 'space-y-6' : 'max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-6'}>
      {!embedded && (
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <span className="inline-block px-3 py-1 rounded-full bg-[#C7F464] text-[#202020] border border-[#202020] text-xs font-bold uppercase tracking-wider">
              Public Directory · PII Redacted
            </span>
            <h1 className="font-display font-bold text-3xl sm:text-4xl text-[#202020] dark:text-[#FFF4E5] mt-2">
              Explore Lost &amp; Found Reports
            </h1>
            <p className="text-sm text-[#77716B] dark:text-[#B8AEA4] mt-1">
              Sensitive identity card details and private inspection marks are automatically protected.
            </p>
          </div>
          <Link
            to="/dashboard/matches"
            className="btn-sunset px-5 py-2.5 rounded-full text-sm font-bold inline-flex items-center gap-2 self-start"
          >
            <Sparkles className="w-4 h-4" /> Open AI Matches
          </Link>
        </div>
      )}

      {/* Search & Filters */}
      <GlassCard className="p-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-4 relative">
            <Search className="w-4 h-4 text-[#77716B] absolute left-3.5 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && fetchItems()}
              placeholder="Search MacBook, wallet, Bellroy..."
              className="w-full pl-10 pr-3 py-2 rounded-xl bg-[#FFF4E5] dark:bg-[#181512] border border-[#E8DCCB] dark:border-[#3A322B] text-sm focus:outline-none focus:border-[#FF6B35]"
            />
          </div>

          <div className="md:col-span-3 relative">
            <MapPin className="w-4 h-4 text-[#77716B] absolute left-3.5 top-3" />
            <input
              type="text"
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && fetchItems()}
              placeholder="Filter by location..."
              className="w-full pl-10 pr-3 py-2 rounded-xl bg-[#FFF4E5] dark:bg-[#181512] border border-[#E8DCCB] dark:border-[#3A322B] text-sm focus:outline-none focus:border-[#FF6B35]"
            />
          </div>

          <div className="md:col-span-2 flex items-center gap-1.5">
            <Filter className="w-4 h-4 text-[#77716B] shrink-0" />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-2.5 py-2 rounded-xl bg-[#FFF4E5] dark:bg-[#181512] border border-[#E8DCCB] dark:border-[#3A322B] text-sm"
            >
              <option value="All">All Categories</option>
              {ITEM_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2 flex items-center gap-1.5">
            <ArrowUpDown className="w-4 h-4 text-[#77716B] shrink-0" />
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as 'newest' | 'oldest')}
              className="w-full px-2.5 py-2 rounded-xl bg-[#FFF4E5] dark:bg-[#181512] border border-[#E8DCCB] dark:border-[#3A322B] text-sm"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
            </select>
          </div>

          <button
            onClick={fetchItems}
            className="md:col-span-1 btn-cobalt px-3 py-2 rounded-xl text-sm font-bold"
          >
            Go
          </button>
        </div>

        <div className="flex flex-wrap gap-2 mt-3 pt-3 border-t border-[#E8DCCB] dark:border-[#3A322B]">
          {(['all', 'lost', 'found'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setType(t)}
              className={`px-4 py-1.5 rounded-full text-xs font-bold capitalize transition-colors border ${
                type === t
                  ? 'bg-[#202020] text-[#FFF4E5] border-[#202020]'
                  : 'bg-[#FFF4E5] dark:bg-[#181512] text-[#77716B] border-[#E8DCCB] hover:border-[#202020]'
              }`}
            >
              {t === 'all' ? 'All Items' : `${t} Items`}
            </button>
          ))}
        </div>
      </GlassCard>

      {/* Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No matching items found"
          description="Try broadening your search keywords, changing the category filter, or clearing the location query."
          action={
            <button
              onClick={() => {
                setSearch('');
                setLocationFilter('');
                setCategory('All');
                setType('all');
              }}
              className="btn-sunset px-5 py-2.5 rounded-full text-sm font-bold"
            >
              Reset Filters
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map((item, idx) => {
            const isLost = item.itemType === 'lost';
            const detailPath = `/items/${item.itemType}/${item._id}`;
            const bgVariant = cardAccentVariants[idx % cardAccentVariants.length];
            return (
              <Link key={`${item.itemType}-${item._id}`} to={detailPath}>
                <div
                  className={`rounded-2xl overflow-hidden h-full flex flex-col border-2 border-[#E8DCCB] dark:border-[#3A322B] editorial-card-hover ${bgVariant}`}
                >
                  <div className="relative h-48 bg-[#FFF4E5] overflow-hidden border-b border-[#E8DCCB] dark:border-[#3A322B]">
                    <img
                      src={item.images?.[0] || '/uploads/demo-macbook.svg'}
                      alt={item.title}
                      className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
                    />
                    <span
                      className={`absolute top-3 left-3 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border border-[#202020] ${
                        isLost ? 'bg-[#F0445E] text-white' : 'bg-[#3155D9] text-white'
                      }`}
                    >
                      {item.itemType}
                    </span>
                    <span className="absolute top-3 right-3 px-3 py-1 rounded-full text-[10px] font-bold bg-white text-[#202020] border border-[#202020]">
                      {item.category}
                    </span>
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                    <div>
                      <h3 className="font-display font-bold text-lg text-[#202020] dark:text-[#FFF4E5] line-clamp-1">
                        {item.title}
                      </h3>
                      <p className="text-xs text-[#77716B] dark:text-[#B8AEA4] mt-1 line-clamp-2 leading-relaxed">
                        {item.description}
                      </p>
                    </div>

                    <div className="space-y-2 pt-3 border-t border-[#E8DCCB] dark:border-[#3A322B] text-xs text-[#77716B] dark:text-[#B8AEA4]">
                      <div className="flex items-center gap-1.5 font-medium text-[#202020] dark:text-[#FFF4E5]">
                        <MapPin className="w-3.5 h-3.5 text-[#FF6B35] shrink-0" />
                        <span className="truncate">{item.location?.name}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-[#3155D9]" />
                          {formatDate(item.dateLost || item.dateFound)}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-[#C7F464] text-[#202020] border border-[#202020]">
                          {item.status}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );

  if (embedded) return content;

  return (
    <div className="min-h-screen flex flex-col bg-[#FFF4E5] dark:bg-[#181512]">
      <PublicNavbar />
      <main className="flex-1">{content}</main>
      <Footer />
    </div>
  );
}
