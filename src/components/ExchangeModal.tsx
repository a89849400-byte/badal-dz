import { useEffect, useMemo, useState } from 'react';
import { ArrowLeftRight, CheckCircle2, Plus } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { useMarketplace } from '../context/MarketplaceContext';
import { MorphModal } from './MorphModal';

type CashMode = 'even' | 'pay' | 'request';

export function ExchangeModal() {
  const { t, formatPrice, pick } = useLanguage();
  const { currentUser } = useAuth();
  const {
    listings,
    exchangeTarget,
    openExchangeModal,
    openCreateWizard,
    createExchangeOffer,
  } = useMarketplace();

  const myActiveListings = useMemo(
    () =>
      currentUser
        ? listings.filter((l) => l.ownerId === currentUser.id && l.status === 'active')
        : [],
    [listings, currentUser]
  );

  const [offeredId, setOfferedId] = useState<string>('');
  const [cashMode, setCashMode] = useState<CashMode>('even');
  const [cashAmount, setCashAmount] = useState<string>('15000');
  const [note, setNote] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (exchangeTarget) {
      setOfferedId(myActiveListings[0]?.id ?? '');
      setCashMode('even');
      setCashAmount('15000');
      setNote('');
    }
  }, [exchangeTarget, myActiveListings]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!exchangeTarget) return;
    const offered = myActiveListings.find((l) => l.id === offeredId);
    if (!offered) return;

    const numericAmount = Math.max(0, Number(cashAmount) || 0);
    const signedDiff =
      cashMode === 'even' ? 0 : cashMode === 'pay' ? numericAmount : -numericAmount;

    setSubmitting(true);
    try {
      await createExchangeOffer({
        targetListing: exchangeTarget,
        offeredListing: offered,
        cashDifferenceDzd: signedDiff,
        note: note.trim(),
      });
      openExchangeModal(null);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <MorphModal
      open={Boolean(exchangeTarget)}
      onClose={() => openExchangeModal(null)}
      title={t.swapModalTitle}
      size="lg"
    >
      {exchangeTarget && (
        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-6">
          {/* Target Listing Preview */}
          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              {t.swapTargetLabel}
            </p>
            <div className="flex items-center gap-3.5 rounded-2xl bg-white/60 dark:bg-slate-900/55 border border-slate-900/8 dark:border-white/10 p-3">
              <img
                src={exchangeTarget.images[0]}
                alt={pick(exchangeTarget.titleAr, exchangeTarget.titleFr)}
                className="h-16 w-20 rounded-xl object-cover shrink-0"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-extrabold text-slate-900 dark:text-white">
                  {pick(exchangeTarget.titleAr, exchangeTarget.titleFr)}
                </p>
                {exchangeTarget.priceDzd && (
                  <p className="font-num text-xs font-bold text-emerald-700 dark:text-emerald-400">
                    {formatPrice(exchangeTarget.priceDzd)}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* User's Active Listings Selector */}
          <div className="space-y-2.5">
            <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
              {t.swapSelectLabel}
            </p>

            {myActiveListings.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-400/40 p-6 text-center space-y-3">
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  {t.swapNoListings}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    openExchangeModal(null);
                    openCreateWizard();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-4 py-2 text-xs font-bold text-white cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  <span>{t.navPostAd}</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {myActiveListings.map((item) => {
                  const selected = offeredId === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setOfferedId(item.id)}
                      className={`relative flex items-center gap-3 rounded-2xl p-2.5 text-start border-2 transition-all cursor-pointer ${
                        selected
                          ? 'border-amber-500 bg-amber-500/10'
                          : 'border-slate-900/6 dark:border-white/10 bg-white/45 dark:bg-slate-900/40 hover:border-amber-500/40'
                      }`}
                    >
                      <img
                        src={item.images[0]}
                        alt={pick(item.titleAr, item.titleFr)}
                        className="h-14 w-16 shrink-0 rounded-xl object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-bold text-slate-900 dark:text-white">
                          {pick(item.titleAr, item.titleFr)}
                        </p>
                        {item.priceDzd && (
                          <p className="font-num mt-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                            {formatPrice(item.priceDzd)}
                          </p>
                        )}
                      </div>
                      {selected && (
                        <CheckCircle2 className="h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Cash Difference Selector */}
          {myActiveListings.length > 0 && (
            <>
              <div className="space-y-3">
                <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                  {t.swapCashLabel}
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'even', label: t.swapDirect },
                      { id: 'pay', label: t.swapPayCash },
                      { id: 'request', label: t.swapRequestCash },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setCashMode(opt.id)}
                      className={`rounded-2xl px-2.5 py-2.5 text-[11.5px] font-bold border transition-all cursor-pointer ${
                        cashMode === opt.id
                          ? 'border-emerald-600 bg-emerald-600 text-white shadow-sm'
                          : 'liquid-glass-subtle text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                {cashMode !== 'even' && (
                  <div className="space-y-2">
                    <div className="relative">
                      <input
                        type="number"
                        min={0}
                        step={500}
                        value={cashAmount}
                        onChange={(e) => setCashAmount(e.target.value)}
                        placeholder={t.swapAmountPlaceholder}
                        className="font-num w-full rounded-2xl bg-white/70 dark:bg-slate-900/60 px-4 py-3 text-sm font-bold text-slate-900 dark:text-white border border-slate-900/10 dark:border-white/15 focus:outline-none focus:border-emerald-500"
                      />
                      <span className="pointer-events-none absolute end-4 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-500">
                        {t.currency}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {[10000, 20000, 35000, 50000].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setCashAmount(String(preset))}
                          className="font-num rounded-full liquid-glass-subtle px-3 py-1 text-[11px] font-bold text-slate-700 dark:text-slate-200 hover:border-emerald-500/40 cursor-pointer"
                        >
                          {formatPrice(preset)}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Note */}
              <div className="space-y-2">
                <label
                  htmlFor="swap-note"
                  className="block text-xs font-bold text-slate-700 dark:text-slate-200"
                >
                  {t.swapNoteLabel}
                </label>
                <textarea
                  id="swap-note"
                  rows={3}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder={t.swapNotePlaceholder}
                  className="w-full rounded-2xl bg-white/70 dark:bg-slate-900/60 px-4 py-3 text-sm text-slate-900 dark:text-white border border-slate-900/10 dark:border-white/15 focus:outline-none focus:border-emerald-500 resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={!offeredId || submitting}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-amber-600 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-amber-600/20 hover:bg-amber-700 disabled:opacity-50 active:scale-[0.98] transition-all cursor-pointer"
              >
                <ArrowLeftRight className="h-4.5 w-4.5" />
                <span>{t.swapSubmit}</span>
              </button>
            </>
          )}
        </form>
      )}
    </MorphModal>
  );
}
