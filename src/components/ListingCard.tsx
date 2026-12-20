import { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeftRight,
  BadgeCheck,
  Gift,
  Heart,
  MapPin,
} from 'lucide-react';
import type { Condition, Listing } from '../types/marketplace';
import { getWilayaByCode } from '../data/wilayas';
import { useLanguage } from '../context/LanguageContext';
import { useMarketplace } from '../context/MarketplaceContext';
import { formatRelativeTime } from '../i18n/translations';

interface ListingCardProps {
  listing: Listing;
  onSelect?: (listing: Listing) => void;
  priority?: boolean;
  previewMode?: boolean;
}

export function getConditionLabel(condition: Condition, t: ReturnType<typeof useLanguage>['t']) {
  switch (condition) {
    case 'new':
      return t.condNew;
    case 'like_new':
      return t.condLikeNew;
    case 'good':
      return t.condGood;
    case 'fair':
      return t.condFair;
  }
}

export function ListingCard({
  listing,
  onSelect,
  priority = false,
  previewMode = false,
}: ListingCardProps) {
  const { t, lang, formatPrice, pick } = useLanguage();
  const { favorites, toggleFavorite, openListing } = useMarketplace();
  const cardRef = useRef<HTMLElement>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, shineX: 50, shineY: 50, active: false });
  const [rippleKey, setRippleKey] = useState(0);

  const isSaved = favorites.includes(listing.id);
  const wilaya = getWilayaByCode(listing.wilayaCode);
  const wilayaName = wilaya ? pick(wilaya.nameAr, wilaya.nameFr) : listing.wilayaCode;
  const title = pick(listing.titleAr, listing.titleFr);
  const exchangeFor =
    listing.exchangeForAr || listing.exchangeForFr
      ? pick(listing.exchangeForAr ?? listing.exchangeForFr ?? '', listing.exchangeForFr ?? listing.exchangeForAr ?? '')
      : '';

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse' || previewMode) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rect = cardRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - y) * 5,
      ry: (x - 0.5) * 6,
      shineX: x * 100,
      shineY: y * 100,
      active: true,
    });
  };

  const handlePointerLeave = () => {
    setTilt((prev) => ({ ...prev, rx: 0, ry: 0, active: false }));
  };

  const handleHeartClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (previewMode) return;
    setRippleKey((k) => k + 1);
    void toggleFavorite(listing.id);
  };

  const handleCardClick = () => {
    if (previewMode) return;
    if (onSelect) onSelect(listing);
    else openListing(listing);
  };

  return (
    <article
      ref={cardRef}
      onClick={handleCardClick}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={{
        transform: tilt.active
          ? `perspective(900px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) translateY(-3px)`
          : 'perspective(900px) rotateX(0deg) rotateY(0deg) translateY(0px)',
      }}
      className={`group relative flex h-full flex-col overflow-hidden rounded-3xl liquid-glass liquid-card-hover p-2.5 ${
        previewMode ? '' : 'cursor-pointer'
      } ${listing.status !== 'active' ? 'opacity-75' : ''}`}
    >
      {/* Subtle dynamic glass specular shine */}
      {tilt.active && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 rounded-3xl opacity-45 transition-opacity"
          style={{
            background: `radial-gradient(280px circle at ${tilt.shineX}% ${tilt.shineY}%, rgba(255,255,255,0.28), transparent 65%)`,
          }}
        />
      )}

      {/* Image */}
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-slate-200/60 dark:bg-slate-800/60">
        <img
          src={listing.images[0]}
          alt={title}
          width={800}
          height={600}
          loading={priority ? undefined : 'lazy'}
          fetchPriority={priority ? 'high' : undefined}
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
        />

        {/* Gradient vignette for badge contrast */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-slate-950/38 to-transparent"
        />

        {/* Floating Condition Badge */}
        <span className="absolute top-2.5 start-2.5 rounded-full bg-white/88 dark:bg-slate-900/82 backdrop-blur-md px-2.5 py-1 text-[11px] font-bold text-slate-800 dark:text-slate-100 shadow-xs">
          {getConditionLabel(listing.condition, t)}
        </span>

        {/* Heart / Save Button with liquid ripple */}
        {!previewMode && (
          <button
            type="button"
            onClick={handleHeartClick}
            aria-label={isSaved ? t.actionSaved : t.actionSave}
            className="absolute top-2.5 end-2.5 flex h-9 w-9 items-center justify-center rounded-full bg-white/88 dark:bg-slate-900/82 backdrop-blur-md shadow-xs transition-transform active:scale-90 cursor-pointer"
          >
            {rippleKey > 0 && (
              <motion.span
                key={rippleKey}
                initial={{ scale: 0.4, opacity: 0.7 }}
                animate={{ scale: 2.1, opacity: 0 }}
                transition={{ duration: 0.5, ease: 'easeOut' }}
                className="pointer-events-none absolute inset-0 rounded-full bg-rose-500/40"
              />
            )}
            <Heart
              className={`h-4 w-4 transition-colors ${
                isSaved
                  ? 'fill-rose-500 text-rose-500'
                  : 'text-slate-700 dark:text-slate-200'
              }`}
            />
          </button>
        )}

        {/* Listing Type / Status Overlay */}
        <div className="absolute bottom-2.5 start-2.5 flex flex-wrap gap-1.5">
          {listing.status !== 'active' ? (
            <span className="rounded-full bg-slate-900/85 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-md">
              {listing.status === 'sold' ? t.statusSold : t.statusSwapped}
            </span>
          ) : listing.type === 'sale' ? (
            <span className="rounded-full bg-emerald-600/92 px-2.5 py-1 text-[11px] font-bold text-white shadow-xs backdrop-blur-md">
              {t.typeSale}
            </span>
          ) : listing.type === 'exchange' ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-600/92 px-2.5 py-1 text-[11px] font-bold text-white shadow-xs backdrop-blur-md">
              <ArrowLeftRight className="h-3 w-3" />
              {t.typeExchange}
            </span>
          ) : listing.type === 'both' ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-900/85 dark:bg-emerald-600/90 px-2.5 py-1 text-[11px] font-bold text-white shadow-xs backdrop-blur-md">
              <ArrowLeftRight className="h-3 w-3" />
              {t.typeBoth}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-teal-600/92 px-2.5 py-1 text-[11px] font-bold text-white shadow-xs backdrop-blur-md">
              <Gift className="h-3 w-3" />
              {t.typeFree}
            </span>
          )}
        </div>
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col justify-between gap-2.5 px-1.5 pt-3 pb-1">
        <div className="space-y-1.5">
          <h3 className="line-clamp-2 text-[15px] font-bold leading-snug text-slate-900 dark:text-slate-50 group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors">
            {title}
          </h3>

          {/* Price or Exchange target */}
          {listing.type === 'free' ? (
            <p className="text-base font-extrabold text-teal-700 dark:text-teal-400">
              {t.freeLabel}
            </p>
          ) : listing.priceDzd ? (
            <p className="font-num text-base font-extrabold text-emerald-700 dark:text-emerald-400">
              {formatPrice(listing.priceDzd)}
            </p>
          ) : null}

          {(listing.type === 'exchange' || listing.type === 'both') && exchangeFor && (
            <p className="flex items-center gap-1 rounded-xl bg-amber-500/12 px-2.5 py-1 text-[11.5px] font-semibold text-amber-800 dark:text-amber-300 line-clamp-1">
              <ArrowLeftRight className="h-3 w-3 shrink-0" />
              <span className="truncate">
                {t.lookingFor} {exchangeFor}
              </span>
            </p>
          )}
        </div>

        {/* Footer metadata */}
        <div className="flex items-center justify-between gap-2 border-t border-slate-900/6 dark:border-white/8 pt-2.5 text-xs text-slate-600 dark:text-slate-400">
          <span className="flex min-w-0 items-center gap-1 truncate">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span className="truncate">{wilayaName}</span>
            {listing.seller.verifiedId && (
              <BadgeCheck
                className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400"
                aria-label={t.verifiedId}
              />
            )}
          </span>
          <span className="font-num shrink-0 text-[11px] font-medium text-slate-500 dark:text-slate-400">
            {formatRelativeTime(listing.createdAt, lang)}
          </span>
        </div>
      </div>
    </article>
  );
}
