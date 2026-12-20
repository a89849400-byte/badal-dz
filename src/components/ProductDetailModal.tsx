import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftRight,
  BadgeCheck,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Eye,
  Flag,
  Heart,
  MapPin,
  Maximize2,
  MessageCircle,
  Phone,
  Share2,
  ShieldAlert,
  Star,
  X,
} from 'lucide-react';
import { getWilayaByCode } from '../data/wilayas';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { useMarketplace } from '../context/MarketplaceContext';
import { formatRelativeTime } from '../i18n/translations';
import { getConditionLabel } from './ListingCard';
import { MorphModal } from './MorphModal';

export function ProductDetailModal() {
  const { t, lang, isRtl, formatPrice, pick } = useLanguage();
  const { currentUser } = useAuth();
  const {
    selectedListing,
    openListing,
    favorites,
    toggleFavorite,
    openExchangeModal,
    openReportModal,
    startChatForListing,
    showToast,
  } = useMarketplace();

  const [activeImage, setActiveImage] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [phoneVisible, setPhoneVisible] = useState(false);
  const [copiedPhone, setCopiedPhone] = useState(false);

  useEffect(() => {
    setActiveImage(0);
    setZoomOpen(false);
    setPhoneVisible(false);
    setCopiedPhone(false);
  }, [selectedListing?.id]);

  if (!selectedListing) {
    return <MorphModal open={false} onClose={() => {}}><div /></MorphModal>;
  }

  const listing = selectedListing;
  const isOwner = Boolean(currentUser && listing.ownerId === currentUser.id);
  const isSaved = favorites.includes(listing.id);
  const title = pick(listing.titleAr, listing.titleFr);
  const description = pick(listing.descriptionAr, listing.descriptionFr);
  const exchangeFor = pick(
    listing.exchangeForAr ?? listing.exchangeForFr ?? '',
    listing.exchangeForFr ?? listing.exchangeForAr ?? ''
  );
  const wilaya = getWilayaByCode(listing.wilayaCode);
  const locationLabel = `${wilaya ? pick(wilaya.nameAr, wilaya.nameFr) : listing.wilayaCode} — ${pick(
    listing.communeAr,
    listing.communeFr
  )}`;

  const images = listing.images.length > 0 ? listing.images : [];
  const nextImg = () => setActiveImage((i) => (i + 1) % images.length);
  const prevImg = () => setActiveImage((i) => (i - 1 + images.length) % images.length);

  const handleCopyPhone = async () => {
    try {
      await navigator.clipboard.writeText(listing.seller.phone);
      setCopiedPhone(true);
      showToast(t.actionCopied, 'emerald');
      setTimeout(() => setCopiedPhone(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}${window.location.pathname}#/listing/${listing.id}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast(t.shareCopied, 'emerald');
    } catch {
      showToast(shareUrl, 'slate');
    }
  };

  return (
    <>
      <MorphModal open={Boolean(selectedListing)} onClose={() => openListing(null)} size="xl">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* Gallery Column */}
          <div className="lg:col-span-7 p-4 sm:p-6">
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-3xl bg-slate-200/60 dark:bg-slate-800/60">
              <img
                src={images[activeImage]}
                alt={`${title} ${activeImage + 1}`}
                className="h-full w-full object-cover"
              />

              {/* Zoom button */}
              <button
                type="button"
                onClick={() => setZoomOpen(true)}
                aria-label={t.zoomImage}
                className="absolute bottom-3 end-3 flex h-10 w-10 items-center justify-center rounded-full bg-slate-950/65 text-white backdrop-blur-md hover:bg-slate-950/85 transition-colors cursor-pointer"
              >
                <Maximize2 className="h-4.5 w-4.5" />
              </button>

              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={prevImg}
                    aria-label="Previous image"
                    className="absolute start-3 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full bg-white/85 dark:bg-slate-900/80 text-slate-900 dark:text-white backdrop-blur-md shadow-md cursor-pointer"
                  >
                    {isRtl ? <ChevronRight className="h-5 w-5" /> : <ChevronLeft className="h-5 w-5" />}
                  </button>
                  <button
                    type="button"
                    onClick={nextImg}
                    aria-label="Next image"
                    className="absolute end-3 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full bg-white/85 dark:bg-slate-900/80 text-slate-900 dark:text-white backdrop-blur-md shadow-md cursor-pointer"
                  >
                    {isRtl ? <ChevronLeft className="h-5 w-5" /> : <ChevronRight className="h-5 w-5" />}
                  </button>
                </>
              )}
            </div>

            {/* Thumbnails */}
            {images.length > 1 && (
              <div className="mt-3 flex gap-2.5 overflow-x-auto no-scrollbar pb-1">
                {images.map((src, idx) => (
                  <button
                    key={`${src}-${idx}`}
                    type="button"
                    onClick={() => setActiveImage(idx)}
                    className={`relative h-16 w-20 shrink-0 overflow-hidden rounded-xl border-2 transition-all cursor-pointer ${
                      activeImage === idx
                        ? 'border-emerald-600 shadow-sm'
                        : 'border-transparent opacity-65 hover:opacity-100'
                    }`}
                  >
                    <img src={src} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}

            {/* Description & Safety Tips */}
            <div className="mt-6 space-y-5">
              <div className="space-y-2">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {t.detailDescription}
                </h3>
                <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300 whitespace-pre-line">
                  {description}
                </p>
              </div>

              <div className="rounded-2xl border border-amber-500/25 bg-amber-500/10 p-4 space-y-2">
                <h4 className="flex items-center gap-2 text-sm font-bold text-amber-900 dark:text-amber-300">
                  <ShieldAlert className="h-4.5 w-4.5 shrink-0" />
                  <span>{t.safetyTitle}</span>
                </h4>
                <ul className="space-y-1.5 text-xs leading-relaxed text-amber-950/85 dark:text-amber-100/90 list-disc ps-5">
                  <li>{t.safetyTip1}</li>
                  <li>{t.safetyTip2}</li>
                  <li>{t.safetyTip3}</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Info & Seller Column */}
          <div className="lg:col-span-5 flex flex-col gap-5 border-t lg:border-t-0 lg:border-s border-slate-900/8 dark:border-white/10 p-4 sm:p-6">
            {/* Header tags */}
            <div className="space-y-3 pe-8">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-slate-900/8 dark:bg-white/12 px-2.5 py-1 text-[11px] font-bold text-slate-800 dark:text-slate-100">
                  {getConditionLabel(listing.condition, t)}
                </span>
                <span
                  className={`rounded-full px-2.5 py-1 text-[11px] font-bold text-white ${
                    listing.type === 'exchange'
                      ? 'bg-amber-600'
                      : listing.type === 'free'
                      ? 'bg-teal-600'
                      : 'bg-emerald-600'
                  }`}
                >
                  {listing.type === 'sale'
                    ? t.typeSale
                    : listing.type === 'exchange'
                    ? t.typeExchange
                    : listing.type === 'both'
                    ? t.typeBoth
                    : t.typeFree}
                </span>
              </div>

              <h2 className="text-xl sm:text-2xl font-extrabold leading-snug text-slate-900 dark:text-white">
                {title}
              </h2>

              {listing.type === 'free' ? (
                <p className="text-2xl font-extrabold text-teal-700 dark:text-teal-400">
                  {t.freeLabel}
                </p>
              ) : listing.priceDzd ? (
                <p className="font-num text-2xl sm:text-3xl font-extrabold text-emerald-700 dark:text-emerald-400">
                  {formatPrice(listing.priceDzd)}
                </p>
              ) : null}

              {(listing.type === 'exchange' || listing.type === 'both') && exchangeFor && (
                <div className="flex items-start gap-2 rounded-2xl bg-amber-500/12 p-3 text-xs font-semibold text-amber-900 dark:text-amber-200">
                  <ArrowLeftRight className="h-4 w-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                  <span>
                    {t.lookingFor} {exchangeFor}
                  </span>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                <span className="flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  {locationLabel}
                </span>
                <span className="font-num flex items-center gap-1">
                  <Eye className="h-3.5 w-3.5" />
                  {listing.views} {t.detailViews}
                </span>
                <span className="font-num">
                  {t.detailPublished} {formatRelativeTime(listing.createdAt, lang)}
                </span>
              </div>
            </div>

            {/* Save & Share */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void toggleFavorite(listing.id)}
                className={`flex flex-1 items-center justify-center gap-2 rounded-2xl px-3 py-2.5 text-xs font-bold border transition-colors cursor-pointer ${
                  isSaved
                    ? 'border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400'
                    : 'liquid-glass-subtle text-slate-700 dark:text-slate-200 hover:border-emerald-500/30'
                }`}
              >
                <Heart className={`h-4 w-4 ${isSaved ? 'fill-rose-500 text-rose-500' : ''}`} />
                <span>{isSaved ? t.actionSaved : t.actionSave}</span>
              </button>
              <button
                type="button"
                onClick={() => void handleShare()}
                className="flex flex-1 items-center justify-center gap-2 rounded-2xl liquid-glass-subtle px-3 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-emerald-500/30 transition-colors cursor-pointer"
              >
                <Share2 className="h-4 w-4" />
                <span>{t.actionShare}</span>
              </button>
            </div>

            {/* Seller Trust Card */}
            <div className="rounded-3xl bg-white/55 dark:bg-slate-900/50 border border-slate-900/8 dark:border-white/10 p-4 space-y-3">
              <div className="flex items-center gap-3">
                <span
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-sm font-extrabold text-white ${listing.seller.avatarColor}`}
                >
                  {listing.seller.initials}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <p className="truncate text-sm font-extrabold text-slate-900 dark:text-white">
                      {pick(listing.seller.nameAr, listing.seller.nameFr)}
                    </p>
                    {listing.seller.verifiedId && (
                      <BadgeCheck className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    )}
                  </div>
                  <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
                    <span className="font-num flex items-center gap-1 font-bold text-amber-600 dark:text-amber-400">
                      <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                      {listing.seller.rating.toFixed(1)}
                    </span>
                    <span className="font-num">({listing.seller.reviewCount})</span>
                    <span>·</span>
                    <span className="font-num">
                      {t.memberSince} {listing.seller.memberSince}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {listing.seller.verifiedPhone && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-2.5 py-1 text-[11px] font-bold text-emerald-800 dark:text-emerald-300">
                    <Check className="h-3 w-3" />
                    {t.verifiedPhone}
                  </span>
                )}
                {listing.seller.verifiedId && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-2.5 py-1 text-[11px] font-bold text-emerald-800 dark:text-emerald-300">
                    <BadgeCheck className="h-3 w-3" />
                    {t.verifiedId}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1 text-center text-xs">
                <div className="rounded-xl bg-slate-900/[0.04] dark:bg-white/[0.06] py-2">
                  <p className="font-num text-sm font-extrabold text-slate-900 dark:text-white">
                    {listing.seller.responseRate}%
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">{t.responseRate}</p>
                </div>
                <div className="rounded-xl bg-slate-900/[0.04] dark:bg-white/[0.06] py-2">
                  <p className="font-num text-sm font-extrabold text-slate-900 dark:text-white">
                    {listing.seller.completedDeals}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">{t.dealsCompleted}</p>
                </div>
              </div>
            </div>

            {/* Primary Actions */}
            <div className="mt-auto space-y-2.5">
              {isOwner ? (
                <div className="rounded-2xl bg-emerald-500/12 p-4 text-center space-y-2">
                  <p className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                    {t.yourListingBanner}
                  </p>
                  <Link
                    to="/dashboard"
                    onClick={() => openListing(null)}
                    className="inline-flex items-center justify-center rounded-full bg-emerald-600 px-5 py-2 text-xs font-bold text-white hover:bg-emerald-700 transition-colors"
                  >
                    {t.manageInDashboard}
                  </Link>
                </div>
              ) : (
                <>
                  {(listing.type === 'exchange' || listing.type === 'both') && (
                    <button
                      type="button"
                      onClick={() => {
                        openListing(null);
                        openExchangeModal(listing);
                      }}
                      className="flex w-full items-center justify-center gap-2 rounded-2xl bg-amber-600 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-amber-600/20 hover:bg-amber-700 active:scale-[0.98] transition-all cursor-pointer"
                    >
                      <ArrowLeftRight className="h-4.5 w-4.5" />
                      <span>{t.actionSwap}</span>
                    </button>
                  )}

                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => void startChatForListing(listing)}
                      className="flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 py-3 text-sm font-bold text-white shadow-md shadow-emerald-600/20 hover:bg-emerald-700 active:scale-[0.98] transition-all cursor-pointer"
                    >
                      <MessageCircle className="h-4 w-4" />
                      <span>{t.actionChat}</span>
                    </button>

                    {!phoneVisible ? (
                      <button
                        type="button"
                        onClick={() => setPhoneVisible(true)}
                        className="flex items-center justify-center gap-2 rounded-2xl liquid-glass-subtle py-3 text-sm font-bold text-slate-900 dark:text-white hover:border-emerald-500/40 transition-colors cursor-pointer"
                      >
                        <Phone className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                        <span>{t.actionCall}</span>
                      </button>
                    ) : (
                      <div className="flex items-center justify-between gap-1 rounded-2xl bg-slate-900 dark:bg-white px-3 py-2.5 text-white dark:text-slate-900">
                        <a
                          href={`tel:${listing.seller.phone.replace(/\s+/g, '')}`}
                          className="font-num text-xs font-extrabold truncate"
                        >
                          {listing.seller.phone}
                        </a>
                        <button
                          type="button"
                          onClick={() => void handleCopyPhone()}
                          aria-label={t.actionCopied}
                          className="rounded-lg p-1 hover:bg-white/15 dark:hover:bg-slate-900/10 cursor-pointer"
                        >
                          {copiedPhone ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                        </button>
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      openListing(null);
                      openReportModal(listing);
                    }}
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 transition-colors cursor-pointer"
                  >
                    <Flag className="h-3.5 w-3.5" />
                    <span>{t.reportBtn}</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </MorphModal>

      {/* Fullscreen Image Zoom Lightbox */}
      {zoomOpen && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setZoomOpen(false)}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/90 p-4 backdrop-blur-md"
        >
          <button
            type="button"
            onClick={() => setZoomOpen(false)}
            aria-label={t.close}
            className="absolute top-4 end-4 flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 cursor-pointer"
          >
            <X className="h-6 w-6" />
          </button>
          <img
            src={images[activeImage]}
            alt={title}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[88svh] max-w-[92vw] rounded-2xl object-contain shadow-2xl"
          />
        </div>
      )}
    </>
  );
}
