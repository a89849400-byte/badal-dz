import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowLeftRight,
  BadgeCheck,
  BarChart3,
  Check,
  Download,
  Eye,
  Flag,
  Lock,
  Package,
  RotateCcw,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Star,
  Trash2,
  UserCog,
  Users,
  XCircle,
} from 'lucide-react';
import type { ExchangeStatus, ModerationStatus, ReportStatus } from '../types/marketplace';
import { CATEGORIES } from '../data/categories';
import { getWilayaByCode } from '../data/wilayas';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { useMarketplace } from '../context/MarketplaceContext';
import { formatRelativeTime } from '../i18n/translations';

type AdminTab = 'overview' | 'listings' | 'users' | 'reports' | 'exchanges' | 'settings';

export function AdminDashboardPage() {
  const { t, lang, formatPrice, pick } = useLanguage();
  const { currentUser, isAdmin, quickLogin, isLiveBackend } = useAuth();
  const {
    listings,
    allUsers,
    reports,
    offers,
    auditLogs,
    platformSettings,
    openListing,
    moderateListing,
    toggleFeaturedListing,
    deleteListing,
    adminUpdateUser,
    adminUpdateReport,
    updateOfferStatus,
    updatePlatformSettings,
    resetDemoData,
    showToast,
  } = useMarketplace();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [search, setSearch] = useState('');
  const [listingFilter, setListingFilter] = useState<'all' | ModerationStatus | 'featured'>('all');
  const [userFilter, setUserFilter] = useState<'all' | 'admin' | 'pending_kyc' | 'suspended'>('all');

  // Local settings draft
  const [reqApproval, setReqApproval] = useState(platformSettings.requireListingApproval);
  const [allowReg, setAllowReg] = useState(platformSettings.allowRegistrations);
  const [bannerActive, setBannerActive] = useState(platformSettings.announcementActive);
  const [bannerAr, setBannerAr] = useState(platformSettings.announcementAr);
  const [bannerFr, setBannerFr] = useState(platformSettings.announcementFr);
  const [supportPhone, setSupportPhone] = useState(platformSettings.supportPhone);

  const pendingListingsCount = useMemo(
    () => listings.filter((l) => (l.moderationStatus ?? 'approved') === 'pending').length,
    [listings]
  );
  const approvedListingsCount = useMemo(
    () => listings.filter((l) => (l.moderationStatus ?? 'approved') === 'approved').length,
    [listings]
  );
  const pendingKycCount = useMemo(
    () => allUsers.filter((u) => u.verificationStatus === 'pending').length,
    [allUsers]
  );
  const openReportsCount = useMemo(
    () => reports.filter((r) => r.status === 'open' || r.status === 'investigating').length,
    [reports]
  );
  const totalVolumeDzd = useMemo(
    () =>
      listings
        .filter((l) => (l.moderationStatus ?? 'approved') === 'approved')
        .reduce((sum, l) => sum + (l.priceDzd ?? 0), 0),
    [listings]
  );

  const categoryStats = useMemo(() => {
    const map = new Map<string, number>();
    for (const l of listings) {
      map.set(l.category, (map.get(l.category) ?? 0) + 1);
    }
    const max = Math.max(1, ...Array.from(map.values()));
    return CATEGORIES.map((c) => ({
      id: c.id,
      label: pick(c.nameAr, c.nameFr),
      count: map.get(c.id) ?? 0,
      pct: Math.round(((map.get(c.id) ?? 0) / max) * 100),
    })).sort((a, b) => b.count - a.count);
  }, [listings, pick]);

  const wilayaStats = useMemo(() => {
    const map = new Map<string, number>();
    for (const l of listings) {
      map.set(l.wilayaCode, (map.get(l.wilayaCode) ?? 0) + 1);
    }
    const sorted = Array.from(map.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);
    const max = Math.max(1, sorted[0]?.[1] ?? 1);
    return sorted.map(([code, count]) => {
      const w = getWilayaByCode(code);
      return {
        code,
        label: w ? `${w.code} · ${pick(w.nameAr, w.nameFr)}` : code,
        count,
        pct: Math.round((count / max) * 100),
      };
    });
  }, [listings, pick]);

  const filteredListings = useMemo(() => {
    const q = search.trim().toLowerCase();
    return listings.filter((l) => {
      const mod = l.moderationStatus ?? 'approved';
      if (listingFilter === 'featured' && !l.featured) return false;
      if (listingFilter !== 'all' && listingFilter !== 'featured' && mod !== listingFilter)
        return false;
      if (q) {
        const hay = `${l.titleAr} ${l.titleFr} ${l.seller.nameAr} ${l.seller.nameFr}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [listings, listingFilter, search]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allUsers.filter((u) => {
      if (userFilter === 'admin' && u.role !== 'admin') return false;
      if (userFilter === 'pending_kyc' && u.verificationStatus !== 'pending') return false;
      if (userFilter === 'suspended' && u.accountStatus !== 'suspended') return false;
      if (q) {
        const hay = `${u.nameAr} ${u.nameFr} ${u.email} ${u.phone}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allUsers, userFilter, search]);

  // Role Guard
  if (!isAdmin) {
    return (
      <main className="mx-auto max-w-lg px-4 pt-28 pb-14 sm:px-6">
        <div className="liquid-glass-strong rounded-[2.25rem] p-8 text-center space-y-5 shadow-2xl">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
            <Lock className="h-8 w-8" />
          </span>
          <div className="space-y-1.5">
            <h1 className="font-ar-display text-2xl font-extrabold text-slate-900 dark:text-white">
              {t.adminAccessDeniedTitle}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              {t.adminAccessDeniedDesc}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            {!isLiveBackend && (
              <button
                type="button"
                onClick={async () => {
                  const admin = await quickLogin('admin');
                  showToast(`${t.authWelcomeToast} ${pick(admin.nameAr, admin.nameFr)}`, 'emerald');
                }}
                className="flex w-full sm:w-auto items-center justify-center gap-2 rounded-full bg-amber-600 px-6 py-3 text-sm font-extrabold text-white shadow-md hover:bg-amber-700 cursor-pointer"
              >
                <ShieldCheck className="h-4.5 w-4.5" />
                <span>{t.authDemoAdminBtn}</span>
              </button>
            )}
            <Link
              to="/login"
              className="flex w-full sm:w-auto items-center justify-center rounded-full liquid-glass-subtle px-6 py-3 text-sm font-bold text-slate-800 dark:text-slate-100"
            >
              {t.navSignIn}
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const handleExportJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      users: allUsers.map(({ passwordHash: _pw, ...safe }) => safe),
      listings,
      offers,
      reports,
      auditLogs,
      platformSettings,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `badaldz-snapshot-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    await updatePlatformSettings({
      requireListingApproval: reqApproval,
      allowRegistrations: allowReg,
      announcementActive: bannerActive,
      announcementAr: bannerAr.trim(),
      announcementFr: bannerFr.trim(),
      supportPhone: supportPhone.trim(),
    });
  };

  const reasonLabel = (reason: string) => {
    switch (reason) {
      case 'scam':
        return t.reportReasonScam;
      case 'spam':
        return t.reportReasonSpam;
      case 'wrong_price':
        return t.reportReasonWrongPrice;
      case 'prohibited':
        return t.reportReasonProhibited;
      default:
        return t.reportReasonOther;
    }
  };

  return (
    <main className="mx-auto max-w-7xl px-4 pt-24 sm:px-6 sm:pt-28 pb-12 space-y-6">
      {/* Header */}
      <section className="liquid-glass-strong rounded-[2rem] p-5 sm:p-7 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex items-start gap-3.5">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-600 to-emerald-600 text-white shadow-md">
            <ShieldCheck className="h-6 w-6" />
          </span>
          <div>
            <h1 className="font-ar-display text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
              {t.adminTitle}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-0.5">
              {t.adminSubtitle}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-3 py-1.5 text-xs font-bold text-amber-800 dark:text-amber-300">
            <Package className="h-3.5 w-3.5" />
            <span className="font-num">{pendingListingsCount}</span> {t.adminFilterPending}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/15 px-3 py-1.5 text-xs font-bold text-rose-700 dark:text-rose-300">
            <Flag className="h-3.5 w-3.5" />
            <span className="font-num">{openReportsCount}</span> {t.adminTabReports}
          </span>
        </div>
      </section>

      {/* Navigation Tabs */}
      <div className="liquid-glass inline-flex max-w-full items-center gap-1 overflow-x-auto no-scrollbar rounded-full p-1.5">
        {(
          [
            { id: 'overview', label: t.adminTabOverview, icon: <BarChart3 className="h-4 w-4" />, badge: 0 },
            { id: 'listings', label: t.adminTabListings, icon: <Package className="h-4 w-4" />, badge: pendingListingsCount },
            { id: 'users', label: t.adminTabUsers, icon: <Users className="h-4 w-4" />, badge: pendingKycCount },
            { id: 'reports', label: t.adminTabReports, icon: <Flag className="h-4 w-4" />, badge: openReportsCount },
            { id: 'exchanges', label: t.adminTabExchanges, icon: <ArrowLeftRight className="h-4 w-4" />, badge: 0 },
            { id: 'settings', label: t.adminTabSettings, icon: <Settings className="h-4 w-4" />, badge: 0 },
          ] as const
        ).map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id);
                setSearch('');
              }}
              className={`flex shrink-0 items-center gap-1.5 rounded-full px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                active
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-md'
                  : 'text-slate-700 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white'
              }`}
            >
              {item.icon}
              <span className="whitespace-nowrap">{item.label}</span>
              {item.badge > 0 && (
                <span
                  className={`font-num rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                    active ? 'bg-amber-500 text-white' : 'bg-amber-500/20 text-amber-800 dark:text-amber-300'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* OVERVIEW */}
      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            <div className="liquid-glass rounded-3xl p-4 sm:p-5 space-y-1">
              <p className="text-xs font-bold text-slate-500 dark:text-slate-400">{t.adminKpiUsers}</p>
              <p className="font-num text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
                {allUsers.length}
              </p>
              <p className="text-[11px] font-semibold text-amber-700 dark:text-amber-400">
                {pendingKycCount} {t.adminKycPending}
              </p>
            </div>
            <div className="liquid-glass rounded-3xl p-4 sm:p-5 space-y-1">
              <p className="text-xs font-bold text-slate-500 dark:text-slate-400">{t.adminKpiListings}</p>
              <p className="font-num text-2xl sm:text-3xl font-extrabold text-emerald-700 dark:text-emerald-400">
                {approvedListingsCount} <span className="text-base text-amber-600">/ {pendingListingsCount}</span>
              </p>
              <p className="font-num text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                {formatPrice(totalVolumeDzd)}
              </p>
            </div>
            <div className="liquid-glass rounded-3xl p-4 sm:p-5 space-y-1">
              <p className="text-xs font-bold text-slate-500 dark:text-slate-400">{t.adminKpiExchanges}</p>
              <p className="font-num text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
                {offers.length}
              </p>
              <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                {offers.filter((o) => o.status === 'completed').length} {t.offerCompleted}
              </p>
            </div>
            <div className="liquid-glass rounded-3xl p-4 sm:p-5 space-y-1">
              <p className="text-xs font-bold text-slate-500 dark:text-slate-400">{t.adminKpiReports}</p>
              <p className="font-num text-2xl sm:text-3xl font-extrabold text-rose-600 dark:text-rose-400">
                {openReportsCount}
              </p>
              <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                {reports.length} {t.adminFilterAll}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Categories Chart */}
            <div className="liquid-glass rounded-3xl p-5 sm:p-6 space-y-4">
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                {t.adminChartCategories}
              </h2>
              <div className="space-y-3">
                {categoryStats.map((item) => (
                  <div key={item.id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-slate-700 dark:text-slate-200">{item.label}</span>
                      <span className="font-num text-emerald-700 dark:text-emerald-400">{item.count}</span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-900/8 dark:bg-white/10">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-emerald-600 to-amber-500 transition-all duration-500"
                        style={{ width: `${item.pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Wilayas Chart */}
            <div className="liquid-glass rounded-3xl p-5 sm:p-6 space-y-4">
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                {t.adminChartWilayas}
              </h2>
              <div className="space-y-3">
                {wilayaStats.map((item) => (
                  <div key={item.code} className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-slate-700 dark:text-slate-200">{item.label}</span>
                      <span className="font-num text-amber-700 dark:text-amber-400">{item.count}</span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-900/8 dark:bg-white/10">
                      <div
                        className="h-full rounded-full bg-emerald-600 transition-all duration-500"
                        style={{ width: `${item.pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Recent Audit Log */}
          <div className="liquid-glass rounded-3xl p-5 sm:p-6 space-y-3">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900 dark:text-white">
              <Activity className="h-4.5 w-4.5 text-emerald-600 dark:text-emerald-400" />
              <span>{t.adminRecentActivity}</span>
            </h2>
            <div className="space-y-2">
              {auditLogs.slice(0, 5).map((entry) => (
                <div
                  key={entry.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-white/45 dark:bg-slate-900/40 px-4 py-2.5 text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`h-2 w-2 rounded-full shrink-0 ${
                        entry.severity === 'success'
                          ? 'bg-emerald-500'
                          : entry.severity === 'warning'
                          ? 'bg-amber-500'
                          : 'bg-slate-400'
                      }`}
                    />
                    <span className="font-bold text-slate-900 dark:text-white">
                      {pick(entry.actionAr, entry.actionFr)}
                    </span>
                    <span className="truncate text-slate-500 dark:text-slate-400">
                      — {entry.targetLabel}
                    </span>
                  </div>
                  <span className="font-num text-[11px] text-slate-500">
                    {formatRelativeTime(entry.createdAt, lang)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* LISTINGS MODERATION */}
      {tab === 'listings' && (
        <div className="liquid-glass rounded-3xl p-4 sm:p-6 space-y-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ['all', t.adminFilterAll],
                  ['pending', `${t.adminFilterPending} (${pendingListingsCount})`],
                  ['approved', t.adminFilterApproved],
                  ['rejected', t.adminFilterRejected],
                  ['featured', t.adminFilterFeatured],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setListingFilter(id)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold cursor-pointer ${
                    listingFilter === id
                      ? 'bg-emerald-600 text-white'
                      : 'liquid-glass-subtle text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="relative md:w-64">
              <Search className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.adminSearchPlaceholder}
                className="w-full rounded-full bg-white/75 dark:bg-slate-900/65 py-2 ps-9 pe-3 text-xs border border-slate-900/10 dark:border-white/15"
              />
            </div>
          </div>

          <div
            tabIndex={0}
            role="region"
            aria-label={t.adminTabListings}
            className="admin-table-wrapper"
          >
            <table className="admin-table text-xs">
              <thead>
                <tr className="text-slate-500 dark:text-slate-400 border-b border-slate-900/8 dark:border-white/10">
                  <th className="py-3 pe-3 text-start font-bold">{t.adminColItem}</th>
                  <th className="py-3 px-3 text-start font-bold">{t.adminColOwner}</th>
                  <th className="py-3 px-3 text-start font-bold">{t.adminColPrice}</th>
                  <th className="py-3 px-3 text-start font-bold">{t.adminColStatus}</th>
                  <th className="py-3 ps-3 text-end font-bold">{t.adminColActions}</th>
                </tr>
              </thead>
              <tbody>
                {filteredListings.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-500">
                      {t.adminNoPendingItems}
                    </td>
                  </tr>
                ) : (
                  filteredListings.map((l) => {
                    const mod = l.moderationStatus ?? 'approved';
                    return (
                      <tr
                        key={l.id}
                        className="border-b border-slate-900/6 dark:border-white/8 last:border-0"
                      >
                        <th className="py-3 pe-3">
                          <div className="flex items-center gap-2.5">
                            <img
                              src={l.images[0]}
                              alt=""
                              className="h-10 w-12 rounded-lg object-cover shrink-0"
                            />
                            <span className="font-bold text-slate-900 dark:text-white line-clamp-1 max-w-[200px]">
                              {pick(l.titleAr, l.titleFr)}
                            </span>
                          </div>
                        </th>
                        <td data-label={t.adminColOwner} className="py-3 px-3 text-slate-600 dark:text-slate-300">
                          {pick(l.seller.nameAr, l.seller.nameFr)}
                        </td>
                        <td data-label={t.adminColPrice} className="py-3 px-3 font-num font-bold text-emerald-700 dark:text-emerald-400">
                          {l.priceDzd ? formatPrice(l.priceDzd) : l.type === 'free' ? t.freeLabel : t.typeExchange}
                        </td>
                        <td data-label={t.adminColStatus} className="py-3 px-3">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${
                              mod === 'approved'
                                ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300'
                                : mod === 'pending'
                                ? 'bg-amber-500/18 text-amber-800 dark:text-amber-300'
                                : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                            }`}
                          >
                            {mod === 'approved'
                              ? t.dashModerationApproved
                              : mod === 'pending'
                              ? t.dashModerationPending
                              : t.dashModerationRejected}
                          </span>
                        </td>
                        <td data-label={t.adminColActions} className="py-3 ps-3">
                          <div className="flex flex-wrap items-center justify-end gap-1.5">
                            {mod !== 'approved' && (
                              <button
                                type="button"
                                onClick={() => void moderateListing(l.id, 'approved')}
                                className="rounded-full bg-emerald-600 px-2.5 py-1 text-[10.5px] font-bold text-white cursor-pointer"
                              >
                                {t.adminApprove}
                              </button>
                            )}
                            {mod !== 'rejected' && (
                              <button
                                type="button"
                                onClick={() =>
                                  void moderateListing(
                                    l.id,
                                    'rejected',
                                    pick('يرجى تحسين الصور والوصف.', 'Veuillez préciser les photos et détails.')
                                  )
                                }
                                className="rounded-full bg-rose-500/12 px-2.5 py-1 text-[10.5px] font-bold text-rose-700 dark:text-rose-300 cursor-pointer"
                              >
                                {t.adminReject}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => void toggleFeaturedListing(l.id)}
                              aria-label={l.featured ? t.adminUnfeature : t.adminFeature}
                              className={`flex h-7 w-7 items-center justify-center rounded-full cursor-pointer ${
                                l.featured
                                  ? 'bg-amber-500 text-white'
                                  : 'liquid-glass-subtle text-slate-500'
                              }`}
                            >
                              <Star className={`h-3.5 w-3.5 ${l.featured ? 'fill-white' : ''}`} />
                            </button>
                            <button
                              type="button"
                              onClick={() => openListing(l)}
                              aria-label="Preview"
                              className="flex h-7 w-7 items-center justify-center rounded-full liquid-glass-subtle text-slate-600 dark:text-slate-300 cursor-pointer"
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void deleteListing(l.id)}
                              aria-label={t.dashDelete}
                              className="flex h-7 w-7 items-center justify-center rounded-full bg-rose-500/12 text-rose-700 dark:text-rose-300 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* USERS & KYC */}
      {tab === 'users' && (
        <div className="liquid-glass rounded-3xl p-4 sm:p-6 space-y-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ['all', t.adminFilterAll],
                  ['pending_kyc', `${t.adminFilterPendingKyc} (${pendingKycCount})`],
                  ['admin', t.adminFilterAdmins],
                  ['suspended', t.adminFilterSuspended],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setUserFilter(id)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold cursor-pointer ${
                    userFilter === id
                      ? 'bg-emerald-600 text-white'
                      : 'liquid-glass-subtle text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="relative md:w-64">
              <Search className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.adminSearchPlaceholder}
                className="w-full rounded-full bg-white/75 dark:bg-slate-900/65 py-2 ps-9 pe-3 text-xs border border-slate-900/10 dark:border-white/15"
              />
            </div>
          </div>

          <div
            tabIndex={0}
            role="region"
            aria-label={t.adminTabUsers}
            className="admin-table-wrapper"
          >
            <table className="admin-table text-xs">
              <thead>
                <tr className="text-slate-500 dark:text-slate-400 border-b border-slate-900/8 dark:border-white/10">
                  <th className="py-3 pe-3 text-start font-bold">{t.adminColUser}</th>
                  <th className="py-3 px-3 text-start font-bold">{t.adminColRole}</th>
                  <th className="py-3 px-3 text-start font-bold">{t.adminColWilaya}</th>
                  <th className="py-3 px-3 text-start font-bold">{t.adminColTrust}</th>
                  <th className="py-3 ps-3 text-end font-bold">{t.adminColActions}</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((u) => {
                  const w = getWilayaByCode(u.wilayaCode);
                  const isSelf = currentUser?.id === u.id;
                  return (
                    <tr
                      key={u.id}
                      className="border-b border-slate-900/6 dark:border-white/8 last:border-0"
                    >
                      <th className="py-3 pe-3">
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[11px] font-extrabold text-white ${u.avatarColor}`}
                          >
                            {u.initials}
                          </span>
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900 dark:text-white truncate">
                              {pick(u.nameAr, u.nameFr)}
                            </p>
                            <p className="font-num text-[10.5px] font-normal text-slate-500 truncate">
                              {u.email}
                            </p>
                          </div>
                        </div>
                      </th>
                      <td data-label={t.adminColRole} className="py-3 px-3">
                        <div className="flex flex-wrap gap-1">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              u.role === 'admin'
                                ? 'bg-amber-500/18 text-amber-800 dark:text-amber-300'
                                : 'bg-slate-900/8 dark:bg-white/10 text-slate-700 dark:text-slate-200'
                            }`}
                          >
                            {u.role === 'admin' ? t.roleAdmin : t.roleUser}
                          </span>
                          {u.accountStatus === 'suspended' && (
                            <span className="rounded-full bg-rose-500/15 px-2 py-0.5 text-[10px] font-bold text-rose-700 dark:text-rose-300">
                              {t.adminAccountSuspended}
                            </span>
                          )}
                        </div>
                      </td>
                      <td data-label={t.adminColWilaya} className="py-3 px-3 text-slate-600 dark:text-slate-300">
                        {w ? `${w.code} · ${pick(w.nameAr, w.nameFr)}` : u.wilayaCode}
                      </td>
                      <td data-label={t.adminColTrust} className="py-3 px-3">
                        <div className="flex items-center gap-1.5">
                          <span className="font-num font-bold text-slate-900 dark:text-white">
                            {u.trustScore}/100
                          </span>
                          <span
                            className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              u.verificationStatus === 'verified'
                                ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300'
                                : u.verificationStatus === 'pending'
                                ? 'bg-amber-500/18 text-amber-800 dark:text-amber-300'
                                : 'bg-slate-900/8 text-slate-500'
                            }`}
                          >
                            {u.verificationStatus === 'verified' && <BadgeCheck className="h-3 w-3" />}
                            {u.verificationStatus === 'verified'
                              ? t.adminKycVerified
                              : u.verificationStatus === 'pending'
                              ? t.adminKycPending
                              : t.adminKycUnverified}
                          </span>
                        </div>
                      </td>
                      <td data-label={t.adminColActions} className="py-3 ps-3">
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          {u.verificationStatus === 'pending' && (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  void adminUpdateUser(
                                    u.id,
                                    {
                                      verificationStatus: 'verified',
                                      verifiedId: true,
                                      trustScore: Math.min(100, u.trustScore + 10),
                                    },
                                    { ar: 'اعتماد توثيق هوية', fr: 'KYC approuvé' }
                                  )
                                }
                                className="rounded-full bg-emerald-600 px-2.5 py-1 text-[10.5px] font-bold text-white cursor-pointer"
                              >
                                {t.adminApproveKyc}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  void adminUpdateUser(
                                    u.id,
                                    { verificationStatus: 'unverified', verifiedId: false },
                                    { ar: 'رفض طلب KYC', fr: 'KYC refusé' }
                                  )
                                }
                                className="rounded-full bg-rose-500/12 px-2.5 py-1 text-[10.5px] font-bold text-rose-700 dark:text-rose-300 cursor-pointer"
                              >
                                {t.adminRejectKyc}
                              </button>
                            </>
                          )}
                          {!isSelf && (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  void adminUpdateUser(
                                    u.id,
                                    { role: u.role === 'admin' ? 'user' : 'admin' },
                                    {
                                      ar: u.role === 'admin' ? 'تحويل لمستخدم' : 'ترقية لمشرف',
                                      fr: u.role === 'admin' ? 'Rétrogradé membre' : 'Promu Admin',
                                    }
                                  )
                                }
                                className="inline-flex items-center gap-1 rounded-full liquid-glass-subtle px-2.5 py-1 text-[10.5px] font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
                              >
                                <UserCog className="h-3 w-3" />
                                <span>{u.role === 'admin' ? t.adminDemoteUser : t.adminPromoteAdmin}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  void adminUpdateUser(
                                    u.id,
                                    {
                                      accountStatus:
                                        u.accountStatus === 'suspended' ? 'active' : 'suspended',
                                    },
                                    {
                                      ar: u.accountStatus === 'suspended' ? 'إعادة تفعيل حساب' : 'إيقاف حساب',
                                      fr: u.accountStatus === 'suspended' ? 'Compte réactivé' : 'Compte suspendu',
                                    }
                                  )
                                }
                                className={`rounded-full px-2.5 py-1 text-[10.5px] font-bold cursor-pointer ${
                                  u.accountStatus === 'suspended'
                                    ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300'
                                    : 'bg-rose-500/12 text-rose-700 dark:text-rose-300'
                                }`}
                              >
                                {u.accountStatus === 'suspended' ? t.adminReactivate : t.adminSuspend}
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* REPORTS QUEUE */}
      {tab === 'reports' && (
        <div className="space-y-4">
          {reports.length === 0 ? (
            <div className="liquid-glass rounded-3xl p-10 text-center text-sm text-slate-500">
              {t.adminNoPendingItems}
            </div>
          ) : (
            reports.map((rep) => {
              const target = listings.find((l) => l.id === rep.listingId);
              return (
                <div key={rep.id} className="liquid-glass rounded-3xl p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <ShieldAlert className="h-4.5 w-4.5 text-rose-600 dark:text-rose-400" />
                      <span className="text-sm font-extrabold text-slate-900 dark:text-white">
                        {reasonLabel(rep.reason)}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${
                          rep.status === 'open'
                            ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                            : rep.status === 'resolved'
                            ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300'
                            : 'bg-slate-900/10 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {rep.status === 'open'
                          ? t.adminReportOpen
                          : rep.status === 'resolved'
                          ? t.adminReportResolved
                          : rep.status === 'dismissed'
                          ? t.adminReportDismissed
                          : t.adminReportInvestigating}
                      </span>
                    </div>
                    <span className="font-num text-[11px] text-slate-500">
                      {pick(rep.reporterNameAr, rep.reporterNameFr)} · {formatRelativeTime(rep.createdAt, lang)}
                    </span>
                  </div>

                  {target && (
                    <div className="flex items-center gap-3 rounded-2xl bg-white/50 dark:bg-slate-900/45 p-2.5">
                      <img src={target.images[0]} alt="" className="h-12 w-14 rounded-xl object-cover shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-extrabold text-slate-900 dark:text-white">
                          {pick(target.titleAr, target.titleFr)}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {pick(target.seller.nameAr, target.seller.nameFr)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => openListing(target)}
                        className="rounded-full liquid-glass-subtle px-3 py-1 text-[11px] font-bold cursor-pointer"
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}

                  <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                    {rep.details}
                  </p>

                  {(rep.status === 'open' || rep.status === 'investigating') && (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => void adminUpdateReport(rep.id, 'resolved' as ReportStatus)}
                        className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white cursor-pointer"
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>{t.adminResolveReport}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void adminUpdateReport(rep.id, 'dismissed' as ReportStatus)}
                        className="inline-flex items-center gap-1 rounded-full liquid-glass-subtle px-3.5 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        <span>{t.adminDismissReport}</span>
                      </button>
                      {target && (
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteListing(target.id);
                            await adminUpdateReport(rep.id, 'resolved' as ReportStatus, 'Listing removed');
                          }}
                          className="ms-auto inline-flex items-center gap-1 rounded-full bg-rose-600 px-3.5 py-1.5 text-xs font-bold text-white cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>{t.adminRemoveListing}</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* EXCHANGES MONITOR */}
      {tab === 'exchanges' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {offers.map((offer) => {
            const targetItem = listings.find((l) => l.id === offer.targetListingId);
            const offeredItem = listings.find((l) => l.id === offer.offeredListingId);
            return (
              <div key={offer.id} className="liquid-glass rounded-3xl p-4 sm:p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-slate-800 dark:text-slate-100">
                    {pick(offer.fromUserNameAr, offer.fromUserNameFr)} ⇄{' '}
                    {pick(offer.toUserNameAr, offer.toUserNameFr)}
                  </span>
                  <span className="font-num font-bold text-emerald-700 dark:text-emerald-400">
                    {offer.cashDifferenceDzd === 0 ? t.offerEven : formatPrice(offer.cashDifferenceDzd)}
                  </span>
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1">
                  <p>
                    • {offeredItem ? pick(offeredItem.titleAr, offeredItem.titleFr) : offer.offeredListingId}
                  </p>
                  <p>
                    • {targetItem ? pick(targetItem.titleAr, targetItem.titleFr) : offer.targetListingId}
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-900/6 dark:border-white/8 pt-2.5">
                  <span className="rounded-full bg-slate-900/8 dark:bg-white/10 px-2.5 py-0.5 text-[11px] font-bold">
                    {offer.status}
                  </span>
                  <select
                    value={offer.status}
                    onChange={(e) => void updateOfferStatus(offer.id, e.target.value as ExchangeStatus)}
                    aria-label="Override exchange status"
                    className="rounded-full bg-white/80 dark:bg-slate-900/75 px-3 py-1 text-[11px] font-bold border border-slate-900/10"
                  >
                    <option value="pending">{t.offerPending}</option>
                    <option value="accepted">{t.offerAccepted}</option>
                    <option value="counter_offer">{t.offerCounter}</option>
                    <option value="completed">{t.offerCompleted}</option>
                    <option value="declined">{t.offerDeclined}</option>
                  </select>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* SETTINGS & AUDIT LOG */}
      {tab === 'settings' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleSaveSettings}
            className="lg:col-span-7 liquid-glass rounded-3xl p-5 sm:p-6 space-y-4"
          >
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
              {t.adminSettingsTitle}
            </h2>

            {[
              {
                checked: reqApproval,
                set: setReqApproval,
                title: t.adminSettingRequireApproval,
                desc: t.adminSettingRequireApprovalDesc,
              },
              {
                checked: allowReg,
                set: setAllowReg,
                title: t.adminSettingAllowReg,
                desc: t.adminSettingAllowRegDesc,
              },
              {
                checked: bannerActive,
                set: setBannerActive,
                title: t.adminSettingBanner,
                desc: t.adminSettingBannerDesc,
              },
            ].map((row) => (
              <label
                key={row.title}
                className="flex items-start justify-between gap-4 rounded-2xl bg-white/45 dark:bg-slate-900/40 p-3.5 cursor-pointer"
              >
                <div className="space-y-0.5">
                  <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                    {row.title}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">{row.desc}</p>
                </div>
                <input
                  type="checkbox"
                  checked={row.checked}
                  onChange={(e) => row.set(e.target.checked)}
                  className="mt-1 h-5 w-5 accent-emerald-600 shrink-0"
                />
              </label>
            ))}

            <div className="space-y-3 pt-1">
              <div className="space-y-1">
                <label htmlFor="set-ban-ar" className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                  {t.adminSettingBannerAr}
                </label>
                <input
                  id="set-ban-ar"
                  type="text"
                  value={bannerAr}
                  onChange={(e) => setBannerAr(e.target.value)}
                  className="w-full rounded-2xl bg-white/75 dark:bg-slate-900/65 px-4 py-2.5 text-xs border border-slate-900/10"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="set-ban-fr" className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                  {t.adminSettingBannerFr}
                </label>
                <input
                  id="set-ban-fr"
                  type="text"
                  value={bannerFr}
                  onChange={(e) => setBannerFr(e.target.value)}
                  className="w-full rounded-2xl bg-white/75 dark:bg-slate-900/65 px-4 py-2.5 text-xs border border-slate-900/10"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="set-phone" className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                  {t.adminSettingSupportPhone}
                </label>
                <input
                  id="set-phone"
                  type="tel"
                  value={supportPhone}
                  onChange={(e) => setSupportPhone(e.target.value)}
                  className="font-num w-full rounded-2xl bg-white/75 dark:bg-slate-900/65 px-4 py-2.5 text-xs border border-slate-900/10"
                />
              </div>
            </div>

            <button
              type="submit"
              className="rounded-full bg-emerald-600 px-6 py-2.5 text-sm font-bold text-white shadow-md hover:bg-emerald-700 cursor-pointer"
            >
              {t.adminSaveSettings}
            </button>

            {/* Data Tools */}
            <div className="border-t border-slate-900/8 dark:border-white/10 pt-4 space-y-2.5">
              <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
                {t.adminDataTools}
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleExportJson}
                  className="inline-flex items-center gap-1.5 rounded-full liquid-glass-subtle px-4 py-2 text-xs font-bold cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>{t.adminExportJson}</span>
                </button>
                {!isLiveBackend && (
                  <button
                    type="button"
                    onClick={() => void resetDemoData()}
                    className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-4 py-2 text-xs font-bold text-amber-800 dark:text-amber-300 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>{t.adminResetDemo}</span>
                  </button>
                )}
              </div>
            </div>
          </form>

          {/* Full Audit Log */}
          <div className="lg:col-span-5 liquid-glass rounded-3xl p-5 sm:p-6 space-y-3">
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
              {t.adminAuditTitle}
            </h2>
            <div className="max-h-[520px] overflow-y-auto space-y-2 pe-1">
              {auditLogs.map((entry) => (
                <div
                  key={entry.id}
                  className="rounded-2xl bg-white/45 dark:bg-slate-900/40 p-3 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-900 dark:text-white">
                      {pick(entry.actionAr, entry.actionFr)}
                    </span>
                    <span className="font-num text-[10px] text-slate-500 shrink-0">
                      {formatRelativeTime(entry.createdAt, lang)}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {pick(entry.actorNameAr, entry.actorNameFr)} · {entry.targetLabel}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
