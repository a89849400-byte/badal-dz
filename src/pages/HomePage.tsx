import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowUpDown, RotateCcw, SearchX } from 'lucide-react';
import type { CategoryId, SortOption } from '../types/marketplace';
import { useLanguage } from '../context/LanguageContext';
import { useMarketplace } from '../context/MarketplaceContext';
import { HeroSearch } from '../components/HeroSearch';
import { FeaturedCarousel } from '../components/FeaturedCarousel';
import { FluidTabSwitcher } from '../components/FluidTabSwitcher';
import { ListingCard } from '../components/ListingCard';
import { ListingSkeleton } from '../components/ListingSkeleton';

export function HomePage() {
  const { t } = useLanguage();
  const { listings, loading, openListing } = useMarketplace();
  const { id: deepLinkId } = useParams<{ id?: string }>();
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<'all' | 'sale' | 'exchange' | 'free'>('all');
  const [category, setCategory] = useState<'all' | CategoryId>('all');
  const [wilayaCode, setWilayaCode] = useState('');
  const [sort, setSort] = useState<SortOption>('newest');

  // Support deep links like #/listing/lst-01 on GitHub Pages
  useEffect(() => {
    if (!deepLinkId || loading) return;
    const found = listings.find((l) => l.id === deepLinkId);
    if (found) {
      openListing(found);
    } else {
      navigate('/', { replace: true });
    }
  }, [deepLinkId, loading, listings, openListing, navigate]);

  const activeListings = useMemo(
    () =>
      listings.filter(
        (l) => l.status === 'active' && (l.moderationStatus ?? 'approved') === 'approved'
      ),
    [listings]
  );

  const featuredListings = useMemo(
    () => activeListings.filter((l) => l.featured),
    [activeListings]
  );

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const item of activeListings) {
      counts[item.category] = (counts[item.category] ?? 0) + 1;
    }
    return counts;
  }, [activeListings]);

  const baseFiltered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return activeListings.filter((item) => {
      if (category !== 'all' && item.category !== category) return false;
      if (wilayaCode && item.wilayaCode !== wilayaCode) return false;
      if (q) {
        const haystack = [
          item.titleAr,
          item.titleFr,
          item.descriptionAr,
          item.descriptionFr,
          item.communeAr,
          item.communeFr,
          item.exchangeForAr ?? '',
          item.exchangeForFr ?? '',
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [activeListings, category, wilayaCode, query]);

  const tabCounts = useMemo(
    () => ({
      all: baseFiltered.length,
      sale: baseFiltered.filter((l) => l.type === 'sale' || l.type === 'both').length,
      exchange: baseFiltered.filter((l) => l.type === 'exchange' || l.type === 'both').length,
      free: baseFiltered.filter((l) => l.type === 'free').length,
    }),
    [baseFiltered]
  );

  const filteredListings = useMemo(() => {
    const byTab = baseFiltered.filter((item) => {
      if (tab === 'all') return true;
      if (tab === 'sale') return item.type === 'sale' || item.type === 'both';
      if (tab === 'exchange') return item.type === 'exchange' || item.type === 'both';
      return item.type === 'free';
    });

    const sorted = [...byTab];
    sorted.sort((a, b) => {
      if (sort === 'price_asc') {
        return (a.priceDzd ?? Number.MAX_SAFE_INTEGER) - (b.priceDzd ?? Number.MAX_SAFE_INTEGER);
      }
      if (sort === 'price_desc') {
        return (b.priceDzd ?? -1) - (a.priceDzd ?? -1);
      }
      if (sort === 'popular') {
        return b.views - a.views;
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
    return sorted;
  }, [baseFiltered, tab, sort]);

  const hasActiveFilters = Boolean(query || category !== 'all' || wilayaCode || tab !== 'all');

  const resetFilters = () => {
    setQuery('');
    setCategory('all');
    setWilayaCode('');
    setTab('all');
    setSort('newest');
  };

  return (
    <main className="mx-auto max-w-7xl px-4 sm:px-6 space-y-10 pb-8">
      <HeroSearch
        query={query}
        onQueryChange={setQuery}
        wilayaCode={wilayaCode}
        onWilayaChange={setWilayaCode}
        category={category}
        onCategoryChange={setCategory}
        categoryCounts={categoryCounts}
      />

      {!hasActiveFilters && <FeaturedCarousel listings={featuredListings} />}

      {/* Feed Controls */}
      <section aria-labelledby="latest-heading" className="space-y-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <h2
              id="latest-heading"
              className="font-ar-display text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white"
            >
              {t.latestTitle}
            </h2>
            <span className="font-num rounded-full liquid-glass-subtle px-3 py-1 text-xs font-bold text-slate-600 dark:text-slate-300">
              {filteredListings.length} {t.resultsCount}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <FluidTabSwitcher value={tab} onChange={setTab} counts={tabCounts} />

            <div className="relative flex items-center">
              <ArrowUpDown className="pointer-events-none absolute start-3 h-3.5 w-3.5 text-slate-500" />
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as SortOption)}
                aria-label="Sort listings"
                className="rounded-full liquid-glass py-2 ps-8 pe-4 text-xs font-bold text-slate-800 dark:text-slate-100 focus:outline-none cursor-pointer"
              >
                <option value="newest">{t.sortNewest}</option>
                <option value="price_asc">{t.sortPriceAsc}</option>
                <option value="price_desc">{t.sortPriceDesc}</option>
                <option value="popular">{t.sortPopular}</option>
              </select>
            </div>
          </div>
        </div>

        {/* Grid */}
        {loading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <ListingSkeleton key={i} />
            ))}
          </div>
        ) : filteredListings.length === 0 ? (
          <div className="liquid-glass mx-auto flex max-w-lg flex-col items-center justify-center rounded-3xl px-6 py-14 text-center space-y-4">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
              <SearchX className="h-7 w-7" />
            </span>
            <div className="space-y-1">
              <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                {t.noResultsTitle}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                {t.noResultsDesc}
              </p>
            </div>
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 transition-colors cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              <span>{t.resetFilters}</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredListings.map((item) => (
              <ListingCard key={item.id} listing={item} />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
