import { useRef } from 'react';
import { ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import type { Listing } from '../types/marketplace';
import { useLanguage } from '../context/LanguageContext';
import { ListingCard } from './ListingCard';

interface FeaturedCarouselProps {
  listings: Listing[];
}

export function FeaturedCarousel({ listings }: FeaturedCarouselProps) {
  const { t, isRtl } = useLanguage();
  const scrollerRef = useRef<HTMLDivElement>(null);

  if (listings.length === 0) return null;

  const scrollByAmount = (direction: 'prev' | 'next') => {
    const el = scrollerRef.current;
    if (!el) return;
    const distance = 320;
    const factor = isRtl ? -1 : 1;
    el.scrollBy({
      left: (direction === 'next' ? distance : -distance) * factor,
      behavior: 'smooth',
    });
  };

  return (
    <section aria-labelledby="featured-heading" className="space-y-4">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2
            id="featured-heading"
            className="font-ar-display flex items-center gap-2 text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white"
          >
            <Sparkles className="h-5 w-5 text-amber-500" />
            <span>{t.featuredTitle}</span>
          </h2>
          <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-300">
            {t.featuredSubtitle}
          </p>
        </div>

        <div className="hidden sm:flex items-center gap-2">
          <button
            type="button"
            onClick={() => scrollByAmount('prev')}
            aria-label={isRtl ? 'التالي' : 'Précédent'}
            className="flex h-9 w-9 items-center justify-center rounded-full liquid-glass text-slate-700 dark:text-slate-200 hover:text-emerald-700 dark:hover:text-emerald-300 transition-colors cursor-pointer"
          >
            {isRtl ? <ChevronRight className="h-4.5 w-4.5" /> : <ChevronLeft className="h-4.5 w-4.5" />}
          </button>
          <button
            type="button"
            onClick={() => scrollByAmount('next')}
            aria-label={isRtl ? 'السابق' : 'Suivant'}
            className="flex h-9 w-9 items-center justify-center rounded-full liquid-glass text-slate-700 dark:text-slate-200 hover:text-emerald-700 dark:hover:text-emerald-300 transition-colors cursor-pointer"
          >
            {isRtl ? <ChevronLeft className="h-4.5 w-4.5" /> : <ChevronRight className="h-4.5 w-4.5" />}
          </button>
        </div>
      </div>

      <div
        ref={scrollerRef}
        className="flex gap-4 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-3 -mx-4 px-4 sm:mx-0 sm:px-0"
      >
        {listings.map((item, idx) => (
          <div
            key={item.id}
            className="w-[272px] sm:w-[295px] shrink-0 snap-start"
          >
            {/* Only first 2 visible carousel cards get high fetch priority (LCP optimization) */}
            <ListingCard listing={item} priority={idx < 2} />
          </div>
        ))}
      </div>
    </section>
  );
}
