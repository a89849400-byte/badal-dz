import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeftRight,
  BadgeCheck,
  Bell,
  Check,
  CheckCircle2,
  Edit3,
  Heart,
  KeyRound,
  LogOut,
  Package,
  Phone,
  Plus,
  RefreshCcw,
  Settings,
  ShieldCheck,
  Star,
  Trash2,
  XCircle,
} from 'lucide-react';
import type { ExchangeOffer, ExchangeStatus } from '../types/marketplace';
import { WILAYAS, getWilayaByCode } from '../data/wilayas';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { useMarketplace } from '../context/MarketplaceContext';
import { formatRelativeTime } from '../i18n/translations';
import { ListingCard } from '../components/ListingCard';
import { AuthForms } from '../components/AuthForms';

type DashTab = 'ads' | 'favorites' | 'offers' | 'notifications' | 'settings';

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
  const { t, lang, formatPrice, pick } = useLanguage();
  const {
    currentUser,
    isAdmin,
    updateProfile,
    changePassword,
    verifyPhone,
    submitIdVerification,
    logout,
  } = useAuth();
  const {
    listings,
    favorites,
    offers,
    myNotifications,
    unreadNotifications,
    markNotificationsRead,
    openCreateWizard,
    openEditWizard,
    updateListingStatus,
    deleteListing,
    updateOfferStatus,
    showToast,
  } = useMarketplace();

  const [tab, setTab] = useState<DashTab>('ads');

  // Counter offer inline editor
  const [counterOfferId, setCounterOfferId] = useState<string | null>(null);
  const [counterAmount, setCounterAmount] = useState('');

  // Profile editor state
  const [pName, setPName] = useState('');
  const [pPhone, setPPhone] = useState('');
  const [pWilaya, setPWilaya] = useState('16');
  const [pBio, setPBio] = useState('');

  // Security & Verification state
  const [curPw, setCurPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [pwError, setPwError] = useState('');
  const [otpOpen, setOtpOpen] = useState(false);
  const [otpInput, setOtpInput] = useState('');
  const [kycNote, setKycNote] = useState('');

  useEffect(() => {
    if (!currentUser) return;
    setPName(pick(currentUser.nameAr, currentUser.nameFr));
    setPPhone(currentUser.phone);
    setPWilaya(currentUser.wilayaCode);
    setPBio(pick(currentUser.bioAr, currentUser.bioFr));
  }, [currentUser, pick]);

  const myAds = useMemo(
    () => (currentUser ? listings.filter((l) => l.ownerId === currentUser.id) : []),
    [listings, currentUser]
  );

  const favoriteListings = useMemo(
    () => listings.filter((l) => favorites.includes(l.id)),
    [listings, favorites]
  );

  const incomingOffers = useMemo(
    () => (currentUser ? offers.filter((o) => o.toUserId === currentUser.id) : []),
    [offers, currentUser]
  );

  const outgoingOffers = useMemo(
    () => (currentUser ? offers.filter((o) => o.fromUserId === currentUser.id) : []),
    [offers, currentUser]
  );

  if (!currentUser) {
    return (
      <main className="mx-auto max-w-lg px-4 pt-24 pb-12 sm:px-6 sm:pt-28">
        <div className="liquid-glass-strong rounded-[2.25rem] p-6 sm:p-8 space-y-5 shadow-2xl">
          <div className="text-center space-y-1.5">
            <h1 className="font-ar-display text-2xl font-extrabold text-slate-900 dark:text-white">
              {t.authGateTitle}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300">{t.authGateDesc}</p>
          </div>
          <AuthForms initialMode="login" />
        </div>
      </main>
    );
  }

  const userWilaya = getWilayaByCode(currentUser.wilayaCode);
  const circumference = 2 * Math.PI * 30;
  const strokeDashoffset = circumference - (currentUser.trustScore / 100) * circumference;

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateProfile({
      nameAr: pName.trim(),
      nameFr: pName.trim(),
      phone: pPhone.trim(),
      wilayaCode: pWilaya,
      bioAr: pBio.trim(),
      bioFr: pBio.trim(),
    });
    showToast(t.dashProfileSaved, 'emerald');
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError('');
    if (newPw.length < 8) {
      setPwError(t.authPasswordError);
      return;
    }
    const res = await changePassword(curPw, newPw);
    if (!res.ok) {
      setPwError(t.authErrWrongPassword);
      return;
    }
    setCurPw('');
    setNewPw('');
    showToast(t.dashPasswordChanged, 'emerald');
  };

  const handleVerifyPhone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otpInput.trim() !== '123456') {
      showToast(t.authResetInvalidCode, 'amber');
      return;
    }
    await verifyPhone();
    setOtpOpen(false);
    setOtpInput('');
    showToast(t.dashPhoneStatusVerified, 'emerald');
  };

  const handleKycSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!kycNote.trim()) return;
    await submitIdVerification(kycNote);
    setKycNote('');
    showToast(t.dashIdSubmittedToast, 'emerald');
  };

  const renderOfferCard = (offer: ExchangeOffer, direction: 'in' | 'out') => {
    const targetItem = listings.find((l) => l.id === offer.targetListingId);
    const offeredItem = listings.find((l) => l.id === offer.offeredListingId);
    const stageIdx = STATUS_STAGE_ORDER.indexOf(offer.status);

    return (
      <div key={offer.id} className="liquid-glass rounded-3xl p-4 sm:p-5 space-y-4">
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

        {offer.status !== 'completed' && offer.status !== 'declined' && (
          <div className="space-y-2.5 border-t border-slate-900/6 dark:border-white/8 pt-3">
            <div className="flex flex-wrap items-center gap-2">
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
                    onClick={() => {
                      setCounterOfferId(counterOfferId === offer.id ? null : offer.id);
                      setCounterAmount(String(offer.cashDifferenceDzd + 10000));
                    }}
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

            {counterOfferId === offer.id && (
              <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-slate-900/[0.04] dark:bg-white/[0.05] p-2.5">
                <input
                  type="number"
                  step={1000}
                  value={counterAmount}
                  onChange={(e) => setCounterAmount(e.target.value)}
                  placeholder={t.dashOfferCounterAmount}
                  className="font-num flex-1 min-w-[140px] rounded-xl bg-white/80 dark:bg-slate-900/70 px-3 py-1.5 text-xs font-bold border border-slate-900/10 dark:border-white/15"
                />
                <button
                  type="button"
                  onClick={() => {
                    void updateOfferStatus(offer.id, 'counter_offer', {
                      cashDifferenceDzd: Number(counterAmount) || 0,
                    });
                    setCounterOfferId(null);
                  }}
                  className="rounded-xl bg-amber-600 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                >
                  {t.dashOfferCounterSend}
                </button>
              </div>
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
              className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-3xl text-xl font-extrabold text-white shadow-lg ${currentUser.avatarColor}`}
            >
              {currentUser.initials}
            </span>
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-ar-display text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
                  {pick(currentUser.nameAr, currentUser.nameFr)}
                </h1>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    isAdmin
                      ? 'bg-amber-500/18 text-amber-800 dark:text-amber-300'
                      : 'bg-slate-900/8 dark:bg-white/10 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {isAdmin ? t.roleAdmin : t.roleUser}
                </span>
                {currentUser.verifiedId && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800 dark:text-emerald-300">
                    <BadgeCheck className="h-3.5 w-3.5" />
                    {t.verifiedId}
                  </span>
                )}
              </div>
              <p className="font-num text-xs text-slate-500 dark:text-slate-400">
                {currentUser.email}
              </p>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-xl">
                {pick(currentUser.bioAr, currentUser.bioFr)}
              </p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                <span>
                  {userWilaya ? pick(userWilaya.nameAr, userWilaya.nameFr) : currentUser.wilayaCode}
                </span>
                <span className="font-num flex items-center gap-1 font-bold text-amber-600 dark:text-amber-400">
                  <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                  {currentUser.rating} ({currentUser.reviewCount})
                </span>
                <span className="font-num">
                  {t.memberSince} {currentUser.memberSince}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
            <div className="flex items-center gap-4 rounded-3xl bg-white/55 dark:bg-slate-900/50 border border-slate-900/6 dark:border-white/10 px-5 py-3.5">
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
                  {currentUser.trustScore}
                </span>
              </div>
              <div>
                <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                  {t.dashTrustScore}
                </p>
                <p className="font-num text-xs text-emerald-700 dark:text-emerald-400 font-semibold">
                  {currentUser.completedDeals} {t.dealsCompleted}
                </p>
              </div>
            </div>

            {isAdmin && (
              <Link
                to="/admin"
                className="flex items-center justify-center gap-2 rounded-2xl bg-amber-600 px-4 py-3 text-xs font-extrabold text-white shadow-md hover:bg-amber-700 transition-colors"
              >
                <ShieldCheck className="h-4 w-4" />
                <span>{t.dashOpenAdminBtn}</span>
              </Link>
            )}
          </div>
        </div>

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
              {incomingOffers.length + outgoingOffers.length}
            </p>
            <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              {t.dashOffersCount}
            </p>
          </div>
        </div>
      </section>

      {/* Tabs + Action */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="liquid-glass inline-flex max-w-full items-center gap-1 overflow-x-auto no-scrollbar rounded-full p-1.5">
          {(
            [
              { id: 'ads', label: t.dashMyAds, icon: <Package className="h-4 w-4" />, count: myAds.length },
              { id: 'favorites', label: t.dashFavorites, icon: <Heart className="h-4 w-4" />, count: favoriteListings.length },
              { id: 'offers', label: t.dashOffers, icon: <ArrowLeftRight className="h-4 w-4" />, count: incomingOffers.length + outgoingOffers.length },
              { id: 'notifications', label: t.dashNotifications, icon: <Bell className="h-4 w-4" />, count: unreadNotifications },
              { id: 'settings', label: t.dashSettings, icon: <Settings className="h-4 w-4" />, count: 0 },
            ] as const
          ).map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex shrink-0 items-center gap-1.5 rounded-full px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                  active
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
                    : 'text-slate-700 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                {item.icon}
                <span className="whitespace-nowrap">{item.label}</span>
                {item.count > 0 && (
                  <span
                    className={`font-num rounded-full px-1.5 py-0.5 text-[10px] ${
                      active ? 'bg-white/25 text-white' : 'bg-slate-900/6 dark:bg-white/10'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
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

      {/* MY ADS */}
      {tab === 'ads' &&
        (myAds.length === 0 ? (
          <div className="liquid-glass rounded-3xl p-12 text-center space-y-3">
            <Package className="mx-auto h-10 w-10 text-slate-400" />
            <p className="text-sm font-bold text-slate-800 dark:text-slate-100">{t.dashNoAds}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {myAds.map((ad) => {
              const mod = ad.moderationStatus ?? 'approved';
              return (
                <div key={ad.id} className="space-y-2.5">
                  <div className="relative">
                    <ListingCard listing={ad} />
                    <span
                      className={`absolute top-4 end-14 rounded-full px-2.5 py-0.5 text-[10px] font-bold shadow-xs ${
                        mod === 'approved'
                          ? 'bg-emerald-600 text-white'
                          : mod === 'pending'
                          ? 'bg-amber-500 text-white'
                          : 'bg-rose-600 text-white'
                      }`}
                    >
                      {mod === 'approved'
                        ? t.dashModerationApproved
                        : mod === 'pending'
                        ? t.dashModerationPending
                        : t.dashModerationRejected}
                    </span>
                  </div>
                  {mod === 'rejected' && ad.moderationNote && (
                    <p className="rounded-xl bg-rose-500/12 px-3 py-1.5 text-[11px] font-semibold text-rose-700 dark:text-rose-300">
                      {ad.moderationNote}
                    </p>
                  )}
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
              );
            })}
          </div>
        ))}

      {/* FAVORITES */}
      {tab === 'favorites' &&
        (favoriteListings.length === 0 ? (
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
        ))}

      {/* OFFERS */}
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

      {/* NOTIFICATIONS */}
      {tab === 'notifications' && (
        <div className="liquid-glass rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
              {t.dashNotifications}
            </h2>
            {unreadNotifications > 0 && (
              <button
                type="button"
                onClick={() => void markNotificationsRead()}
                className="rounded-full liquid-glass-subtle px-3.5 py-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-400 cursor-pointer"
              >
                {t.markAllRead}
              </button>
            )}
          </div>

          {myNotifications.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500">{t.noNotifications}</p>
          ) : (
            <div className="space-y-2.5">
              {myNotifications.map((n) => (
                <div
                  key={n.id}
                  className={`rounded-2xl p-4 flex items-start justify-between gap-3 border ${
                    n.read
                      ? 'bg-white/40 dark:bg-slate-900/35 border-slate-900/6 dark:border-white/8'
                      : 'bg-emerald-500/12 border-emerald-500/25'
                  }`}
                >
                  <div className="space-y-1">
                    <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                      {pick(n.titleAr, n.titleFr)}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {pick(n.bodyAr, n.bodyFr)}
                    </p>
                  </div>
                  <span className="font-num shrink-0 text-[11px] font-medium text-slate-500">
                    {formatRelativeTime(n.createdAt, lang)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* PROFILE, SECURITY & VERIFICATION SETTINGS */}
      {tab === 'settings' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Personal Profile Form */}
          <form onSubmit={handleSaveProfile} className="liquid-glass rounded-3xl p-5 sm:p-6 space-y-4">
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
              {t.dashProfileTitle}
            </h2>
            <div className="space-y-1.5">
              <label htmlFor="prof-name" className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                {t.authNameLabel}
              </label>
              <input
                id="prof-name"
                type="text"
                required
                value={pName}
                onChange={(e) => setPName(e.target.value)}
                className="w-full rounded-2xl bg-white/75 dark:bg-slate-900/65 px-4 py-2.5 text-sm border border-slate-900/10 dark:border-white/15"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label htmlFor="prof-phone" className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                  {t.authPhoneLabel}
                </label>
                <input
                  id="prof-phone"
                  type="tel"
                  required
                  value={pPhone}
                  onChange={(e) => setPPhone(e.target.value)}
                  className="font-num w-full rounded-2xl bg-white/75 dark:bg-slate-900/65 px-4 py-2.5 text-sm border border-slate-900/10 dark:border-white/15"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="prof-wilaya" className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                  {t.authWilayaLabel}
                </label>
                <select
                  id="prof-wilaya"
                  value={pWilaya}
                  onChange={(e) => setPWilaya(e.target.value)}
                  className="w-full rounded-2xl bg-white/75 dark:bg-slate-900/75 px-4 py-2.5 text-sm font-semibold border border-slate-900/10 dark:border-white/15"
                >
                  {WILAYAS.map((w) => (
                    <option key={w.code} value={w.code}>
                      {w.code} - {pick(w.nameAr, w.nameFr)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="prof-bio" className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                {t.dashBioLabel}
              </label>
              <textarea
                id="prof-bio"
                rows={3}
                value={pBio}
                onChange={(e) => setPBio(e.target.value)}
                className="w-full rounded-2xl bg-white/75 dark:bg-slate-900/65 px-4 py-2.5 text-sm border border-slate-900/10 dark:border-white/15 resize-none"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <button
                type="submit"
                className="rounded-full bg-emerald-600 px-6 py-2.5 text-sm font-bold text-white shadow-md hover:bg-emerald-700 cursor-pointer"
              >
                {t.dashSaveProfile}
              </button>
              <button
                type="button"
                onClick={() => void logout()}
                className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/12 px-4 py-2.5 text-xs font-bold text-rose-700 dark:text-rose-300 cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                <span>{t.navSignOut}</span>
              </button>
            </div>
          </form>

          <div className="space-y-6">
            {/* Verification & KYC */}
            <div className="liquid-glass rounded-3xl p-5 sm:p-6 space-y-4">
              <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900 dark:text-white">
                <ShieldCheck className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                <span>{t.dashVerificationTitle}</span>
              </h2>

              {/* Phone Verification */}
              <div className="rounded-2xl bg-white/50 dark:bg-slate-900/45 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-100">
                    <Phone className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                    {currentUser.verifiedPhone ? t.dashPhoneStatusVerified : currentUser.phone}
                  </span>
                  {currentUser.verifiedPhone ? (
                    <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <button
                      type="button"
                      onClick={() => setOtpOpen((o) => !o)}
                      className="rounded-full bg-emerald-600 px-3 py-1 text-[11px] font-bold text-white cursor-pointer"
                    >
                      {t.dashPhoneVerifyBtn}
                    </button>
                  )}
                </div>

                {otpOpen && !currentUser.verifiedPhone && (
                  <form onSubmit={handleVerifyPhone} className="space-y-2 pt-1">
                    <p className="text-[11px] text-amber-800 dark:text-amber-300 font-semibold">
                      {t.dashPhoneOtpHint}
                    </p>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        inputMode="numeric"
                        value={otpInput}
                        onChange={(e) => setOtpInput(e.target.value)}
                        placeholder="123456"
                        className="font-num flex-1 rounded-xl bg-white/80 dark:bg-slate-900/75 px-3 py-2 text-xs font-bold border border-slate-900/10"
                      />
                      <button
                        type="submit"
                        className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white cursor-pointer"
                      >
                        {t.dashPhoneVerifyConfirm}
                      </button>
                    </div>
                  </form>
                )}
              </div>

              {/* National ID KYC */}
              <div className="rounded-2xl bg-white/50 dark:bg-slate-900/45 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-100">
                    <BadgeCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                    {currentUser.verificationStatus === 'verified'
                      ? t.dashIdStatusVerified
                      : currentUser.verificationStatus === 'pending'
                      ? t.dashIdStatusPending
                      : t.dashIdStatusUnverified}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      currentUser.verificationStatus === 'verified'
                        ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300'
                        : currentUser.verificationStatus === 'pending'
                        ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                        : 'bg-slate-900/10 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {currentUser.verificationStatus === 'verified'
                      ? t.adminKycVerified
                      : currentUser.verificationStatus === 'pending'
                      ? t.adminKycPending
                      : t.adminKycUnverified}
                  </span>
                </div>

                {currentUser.verificationStatus === 'unverified' && (
                  <form onSubmit={handleKycSubmit} className="space-y-2 pt-1">
                    <input
                      type="text"
                      required
                      value={kycNote}
                      onChange={(e) => setKycNote(e.target.value)}
                      placeholder={t.dashIdNotePlaceholder}
                      className="w-full rounded-xl bg-white/80 dark:bg-slate-900/75 px-3 py-2 text-xs border border-slate-900/10"
                    />
                    <button
                      type="submit"
                      className="rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white hover:bg-amber-700 cursor-pointer"
                    >
                      {t.dashIdSubmitBtn}
                    </button>
                  </form>
                )}
              </div>
            </div>

            {/* Password Change */}
            <form onSubmit={handlePasswordChange} className="liquid-glass rounded-3xl p-5 sm:p-6 space-y-3.5">
              <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900 dark:text-white">
                <KeyRound className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                <span>{t.dashSecurityTitle}</span>
              </h2>
              {pwError && (
                <p className="flex items-center gap-1.5 rounded-xl bg-rose-500/12 px-3 py-2 text-xs font-bold text-rose-700 dark:text-rose-300">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  <span>{pwError}</span>
                </p>
              )}
              <input
                type="password"
                required
                autoComplete="current-password"
                value={curPw}
                onChange={(e) => setCurPw(e.target.value)}
                placeholder={t.authCurrentPasswordLabel}
                className="font-num w-full rounded-2xl bg-white/75 dark:bg-slate-900/65 px-4 py-2.5 text-sm border border-slate-900/10 dark:border-white/15"
              />
              <input
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={newPw}
                onChange={(e) => setNewPw(e.target.value)}
                placeholder={t.authNewPasswordLabel}
                className="font-num w-full rounded-2xl bg-white/75 dark:bg-slate-900/65 px-4 py-2.5 text-sm border border-slate-900/10 dark:border-white/15"
              />
              <button
                type="submit"
                className="rounded-full bg-slate-900 dark:bg-white px-5 py-2 text-xs font-bold text-white dark:text-slate-900 cursor-pointer"
              >
                {t.dashChangePasswordBtn}
              </button>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
