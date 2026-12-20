import { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  BadgeCheck,
  Check,
  CheckCircle2,
  Edit3,
  Heart,
  Package,
  Plus,
  RefreshCcw,
  Star,
  Trash2,
  XCircle,
} from 'lucide-react';
import type { ExchangeOffer, ExchangeStatus } from '../types/marketplace';
import { getWilayaByCode } from '../data/wilayas';
import { useLanguage } from '../context/LanguageContext';
import { useMarketplace } from '../context/MarketplaceContext';
import { ListingCard } from '../components/ListingCard';

type DashTab = 'ads' | 'favorites' | 'offers';

const STATUS_STAGE_ORDER: ExchangeStatus[] = ['pending', 'accepted', 'counter_offer', 'completed'];

function getOfferStatusLabel(status: ExchangeStatus, t: ReturnType<typeof useLanguage>['t']) {
  switch (status) {
    case 'pending':
      return t.offerPending;
    case 'accepted':
      return t.offerAccepted;
    case 'counter_offer':
      return t.offerCounter;
    case 'completed':
      return t.offerCompleted;
    case 'declined':
      return t.offerDeclined;
  }
}

function getOfferStatusBadge(status: ExchangeStatus) {
  switch (status) {
    case 'pending':
      return 'bg-amber-500/15 text-amber-800 dark:text-amber-300';
    case 'accepted':
      return 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300';
    case 'counter_offer':
      return 'bg-slate-900/10 dark:bg-white/15 text-slate-800 dark:text-slate-100';
    case 'completed':
      return 'bg-emerald-600 text-white';
    case 'declined':
      return 'bg-rose-500/15 text-rose-700 dark:text-rose-300';
  }
}

export function DashboardPage() {
  const { t, formatPrice, pick } = useLanguage();
  const {
    user,
    listings,
    favorites,
    offers,
    openCreateWizard,
    openEditWizard,
    updateListingStatus,
    deleteListing,
    updateOfferStatus,
  } = useMarketplace();

  const [tab, setTab] = useState<DashTab>('ads');

  const myAds = useMemo(
    () => listings.filter((l) => l.ownerId === user.id),
    [listings, user.id]
  );

  const favoriteListings = useMemo(
    () => listings.filter((l) => favorites.includes(l.id)),
    [listings, favorites]
  );

  const incomingOffers = useMemo(
    () => offers.filter((o) => o.toUserId === user.id),
    [offers, user.id]
  );

  const outgoingOffers = useMemo(
    () => offers.filter((o) => o.fromUserId === user.id),
    [offers, user.id]
  );

  const userWilaya = getWilayaByCode(user.wilayaCode);

  const circumference = 2 * Math.PI * 30;
  const strokeDashoffset = circumference - (user.trustScore / 100) * circumference;

  const renderOfferCard = (offer: ExchangeOffer, direction: 'in' | 'out') => {
    const targetItem = listings.find((l) => l.id === offer.targetListingId);
    const offeredItem = listings.find((l) => l.id === offer.offeredListingId);
    const stageIdx = STATUS_STAGE_ORDER.indexOf(offer.status);

    return (
      <div
        key={offer.id}
        className="liquid-glass rounded-3xl p-4 sm:p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
              {direction === 'in'
                ? pick(offer.fromUserNameAr, offer.fromUserNameFr)
                : pick(offer.toUserNameAr, offer.toUserNameFr)}
            </span>
            <span className="text-slate-400">·</span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${getOfferStatusBadge(
                offer.status
              )}`}
            >
              {getOfferStatusLabel(offer.status, t)}
            </span>
          </div>

          <span className="font-num text-xs font-extrabold text-emerald-700 dark:text-emerald-400">
            {offer.cashDifferenceDzd === 0
              ? t.offerEven
              : offer.cashDifferenceDzd > 0
              ? `${t.offerYouPay} +${formatPrice(offer.cashDifferenceDzd)}`
              : `${t.offerYouGet} ${formatPrice(Math.abs(offer.cashDifferenceDzd))}`}
          </span>
        </div>

        {/* Swapped Items Pair */}
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-center gap-3">
          <div className="flex items-center gap-3 rounded-2xl bg-white/55 dark:bg-slate-900/50 p-2.5">
            {offeredItem ? (
              <img
                src={offeredItem.images[0]}
                alt=""
                className="h-12 w-14 rounded-xl object-cover shrink-0"
              />
            ) : (
              <div className="h-12 w-14 rounded-xl bg-slate-300/40 shrink-0" />
            )}
            <p className="text-xs font-bold text-slate-900 dark:text-white line-clamp-2">
              {offeredItem ? pick(offeredItem.titleAr, offeredItem.titleFr) : offer.offeredListingId}
            </p>
          </div>

          <span className="mx-auto flex h-8 w-8 items-center justify-center rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400">
            <ArrowLeftRight className="h-4 w-4" />
          </span>

          <div className="flex items-center gap-3 rounded-2xl bg-white/55 dark:bg-slate-900/50 p-2.5">
            {targetItem ? (
              <img
                src={targetItem.images[0]}
                alt=""
                className="h-12 w-14 rounded-xl object-cover shrink-0"
              />
            ) : (
              <div className="h-12 w-14 rounded-xl bg-slate-300/40 shrink-0" />
            )}
            <p className="text-xs font-bold text-slate-900 dark:text-white line-clamp-2">
              {targetItem ? pick(targetItem.titleAr, targetItem.titleFr) : offer.targetListingId}
            </p>
          </div>
        </div>

        {offer.note && (
          <p className="rounded-xl bg-slate-900/[0.03] dark:bg-white/[0.04] px-3.5 py-2 text-xs text-slate-600 dark:text-slate-300">
            {offer.note}
          </p>
        )}

        {/* 4-Stage Visual Tracker */}
        {offer.status !== 'declined' && (
          <div className="grid grid-cols-4 gap-1.5 pt-1">
            {STATUS_STAGE_ORDER.map((stage, idx) => {
              const reached = stageIdx >= idx;
              return (
                <div key={stage} className="space-y-1">
                  <div
                    className={`h-1.5 w-full rounded-full transition-colors ${
                      reached ? 'bg-emerald-600' : 'bg-slate-900/10 dark:bg-white/10'
                    }`}
                  />
                  <p
                    className={`text-[10px] font-bold truncate text-center ${
                      reached ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-400'
                    }`}
                  >
                    {getOfferStatusLabel(stage, t)}
                  </p>
                </div>
              );
            })}
          </div>
        )}

        {/* Interactive Actions */}
        {offer.status !== 'completed' && offer.status !== 'declined' && (
          <div className="flex flex-wrap items-center gap-2 border-t border-slate-900/6 dark:border-white/8 pt-3">
            {direction === 'in' && offer.status === 'pending' && (
              <>
                <button
                  type="button"
                  onClick={() => void updateOfferStatus(offer.id, 'accepted')}
                  className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>{t.offerAcceptBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void updateOfferStatus(offer.id, 'counter_offer', {
                      cashDifferenceDzd: offer.cashDifferenceDzd + 10000,
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-full liquid-glass-subtle px-3.5 py-1.5 text-xs font-bold text-slate-800 dark:text-slate-100 cursor-pointer"
                >
                  <ArrowLeftRight className="h-3.5 w-3.5" />
                  <span>{t.offerCounterBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void updateOfferStatus(offer.id, 'declined')}
                  className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/12 px-3.5 py-1.5 text-xs font-bold text-rose-700 dark:text-rose-300 cursor-pointer"
                >
                  <XCircle className="h-3.5 w-3.5" />
                  <span>{t.offerDeclineBtn}</span>
                </button>
              </>
            )}

            {(offer.status === 'accepted' || offer.status === 'counter_offer') && (
              <button
                type="button"
                onClick={() => void updateOfferStatus(offer.id, 'completed')}
                className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>{t.offerCompleteBtn}</span>
              </button>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <main className="mx-auto max-w-7xl px-4 pt-24 sm:px-6 sm:pt-28 pb-10 space-y-8">
      {/* Profile & Trust Score Header */}
      <section className="liquid-glass-strong rounded-[2rem] p-5 sm:p-7">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="flex items-start gap-4">
            <span
              className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-3xl text-xl font-extrabold text-white shadow-lg ${user.avatarColor}`}
            >
              {user.initials}
            </span>
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
                  {pick(user.nameAr, user.nameFr)}
                </h1>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800 dark:text-emerald-300">
                  <BadgeCheck className="h-3.5 w-3.5" />
                  {t.verifiedId}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-xl">
                {pick(user.bioAr, user.bioFr)}
              </p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                <span>{userWilaya ? pick(userWilaya.nameAr, userWilaya.nameFr) : user.wilayaCode}</span>
                <span className="font-num flex items-center gap-1 font-bold text-amber-600 dark:text-amber-400">
                  <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                  {user.rating} ({user.reviewCount})
                </span>
                <span className="font-num">
                  {t.memberSince} {user.memberSince}
                </span>
              </div>
            </div>
          </div>

          {/* Trust Score Ring */}
          <div className="flex items-center gap-4 rounded-3xl bg-white/55 dark:bg-slate-900/50 border border-slate-900/6 dark:border-white/10 px-5 py-3.5 shrink-0">
            <div className="relative h-[72px] w-[72px]">
              <svg className="h-full w-full -rotate-90" viewBox="0 0 72 72">
                <circle
                  cx="36"
                  cy="36"
                  r="30"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="6"
                  className="text-slate-900/10 dark:text-white/10"
                />
                <circle
                  cx="36"
                  cy="36"
                  r="30"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  className="text-emerald-600 dark:text-emerald-400 transition-all duration-700"
                />
              </svg>
              <span className="font-num absolute inset-0 flex items-center justify-center text-lg font-extrabold text-slate-900 dark:text-white">
                {user.trustScore}
              </span>
            </div>
            <div>
              <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                {t.dashTrustScore}
              </p>
              <p className="font-num text-xs text-emerald-700 dark:text-emerald-400 font-semibold">
                {user.completedDeals} {t.dealsCompleted}
              </p>
            </div>
          </div>
        </div>

        {/* Summary Stats */}
        <div className="mt-6 grid grid-cols-3 gap-3">
          <div className="rounded-2xl bg-white/50 dark:bg-slate-900/45 p-3.5 text-center">
            <p className="font-num text-2xl font-extrabold text-slate-900 dark:text-white">
              {myAds.filter((a) => a.status === 'active').length}
            </p>
            <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              {t.dashActiveCount}
            </p>
          </div>
          <div className="rounded-2xl bg-white/50 dark:bg-slate-900/45 p-3.5 text-center">
            <p className="font-num text-2xl font-extrabold text-rose-600 dark:text-rose-400">
              {favoriteListings.length}
            </p>
            <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              {t.dashSavedCount}
            </p>
          </div>
          <div className="rounded-2xl bg-white/50 dark:bg-slate-900/45 p-3.5 text-center">
            <p className="font-num text-2xl font-extrabold text-amber-600 dark:text-amber-400">
              {offers.length}
            </p>
            <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              {t.dashOffersCount}
            </p>
          </div>
        </div>
      </section>

      {/* Tabs + Action */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="liquid-glass inline-flex items-center gap-1 rounded-full p-1.5">
          {(
            [
              { id: 'ads', label: t.dashMyAds, icon: <Package className="h-4 w-4" />, count: myAds.length },
              { id: 'favorites', label: t.dashFavorites, icon: <Heart className="h-4 w-4" />, count: favoriteListings.length },
              { id: 'offers', label: t.dashOffers, icon: <ArrowLeftRight className="h-4 w-4" />, count: offers.length },
            ] as const
          ).map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                  active
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
                    : 'text-slate-700 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
                <span
                  className={`font-num rounded-full px-1.5 py-0.5 text-[10px] ${
                    active ? 'bg-white/25 text-white' : 'bg-slate-900/6 dark:bg-white/10'
                  }`}
                >
                  {item.count}
                </span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={openCreateWizard}
          className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-emerald-600/20 hover:bg-emerald-700 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>{t.navPostAd}</span>
        </button>
      </div>

      {/* Tab Content */}
      {tab === 'ads' && (
        myAds.length === 0 ? (
          <div className="liquid-glass rounded-3xl p-12 text-center space-y-3">
            <Package className="mx-auto h-10 w-10 text-slate-400" />
            <p className="text-sm font-bold text-slate-800 dark:text-slate-100">{t.dashNoAds}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {myAds.map((ad) => (
              <div key={ad.id} className="space-y-2.5">
                <ListingCard listing={ad} />
                <div className="flex flex-wrap items-center gap-2 px-1">
                  <button
                    type="button"
                    onClick={() => openEditWizard(ad)}
                    className="inline-flex items-center gap-1 rounded-full liquid-glass-subtle px-3 py-1.5 text-[11px] font-bold text-slate-800 dark:text-slate-100 hover:border-emerald-500/40 cursor-pointer"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    <span>{t.dashEdit}</span>
                  </button>
                  {ad.status === 'active' ? (
                    <>
                      <button
                        type="button"
                        onClick={() => void updateListingStatus(ad.id, 'sold')}
                        className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-3 py-1.5 text-[11px] font-bold text-emerald-800 dark:text-emerald-300 cursor-pointer"
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>{t.dashMarkSold}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void updateListingStatus(ad.id, 'swapped')}
                        className="inline-flex items-center gap-1 rounded-full bg-amber-500/12 px-3 py-1.5 text-[11px] font-bold text-amber-800 dark:text-amber-300 cursor-pointer"
                      >
                        <ArrowLeftRight className="h-3.5 w-3.5" />
                        <span>{t.dashMarkSwapped}</span>
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void updateListingStatus(ad.id, 'active')}
                      className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-3 py-1.5 text-[11px] font-bold text-emerald-800 dark:text-emerald-300 cursor-pointer"
                    >
                      <RefreshCcw className="h-3.5 w-3.5" />
                      <span>{t.dashReactivate}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void deleteListing(ad.id)}
                    className="ms-auto inline-flex items-center gap-1 rounded-full bg-rose-500/12 px-3 py-1.5 text-[11px] font-bold text-rose-700 dark:text-rose-300 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>{t.dashDelete}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )
      )}

      {tab === 'favorites' && (
        favoriteListings.length === 0 ? (
          <div className="liquid-glass rounded-3xl p-12 text-center space-y-2">
            <Heart className="mx-auto h-10 w-10 text-slate-400" />
            <p className="text-base font-extrabold text-slate-900 dark:text-white">
              {t.dashNoFavs}
            </p>
            <p className="text-sm text-slate-600 dark:text-slate-400">{t.dashNoFavsDesc}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {favoriteListings.map((item) => (
              <ListingCard key={item.id} listing={item} />
            ))}
          </div>
        )
      )}

      {tab === 'offers' && (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
          <div className="space-y-4">
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
              {t.dashIncoming} ({incomingOffers.length})
            </h2>
            {incomingOffers.length === 0 ? (
              <p className="liquid-glass rounded-3xl p-8 text-center text-sm text-slate-500">
                {t.dashNoOffers}
              </p>
            ) : (
              incomingOffers.map((offer) => renderOfferCard(offer, 'in'))
            )}
          </div>

          <div className="space-y-4">
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
              {t.dashOutgoing} ({outgoingOffers.length})
            </h2>
            {outgoingOffers.length === 0 ? (
              <p className="liquid-glass rounded-3xl p-8 text-center text-sm text-slate-500">
                {t.dashNoOffers}
              </p>
            ) : (
              outgoingOffers.map((offer) => renderOfferCard(offer, 'out'))
            )}
          </div>
        </div>
      )}
    </main>
  );
}
