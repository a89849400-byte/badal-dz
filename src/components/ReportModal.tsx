import { useState } from 'react';
import { Flag } from 'lucide-react';
import type { ReportReason } from '../types/marketplace';
import { useLanguage } from '../context/LanguageContext';
import { useMarketplace } from '../context/MarketplaceContext';
import { MorphModal } from './MorphModal';

export function ReportModal() {
  const { t, pick } = useLanguage();
  const { reportTarget, openReportModal, submitListingReport } = useMarketplace();
  const [reason, setReason] = useState<ReportReason>('scam');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportTarget) return;
    setSubmitting(true);
    try {
      await submitListingReport(reportTarget.id, reason, details);
      setDetails('');
      setReason('scam');
      openReportModal(null);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <MorphModal
      open={Boolean(reportTarget)}
      onClose={() => openReportModal(null)}
      title={t.reportModalTitle}
      size="md"
    >
      {reportTarget && (
        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-3 rounded-2xl bg-white/60 dark:bg-slate-900/50 border border-slate-900/8 dark:border-white/10 p-3">
            <img
              src={reportTarget.images[0]}
              alt=""
              className="h-12 w-14 rounded-xl object-cover shrink-0"
            />
            <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
              {pick(reportTarget.titleAr, reportTarget.titleFr)}
            </p>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="report-reason" className="block text-xs font-bold text-slate-700 dark:text-slate-200">
              {t.reportReasonLabel}
            </label>
            <select
              id="report-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value as ReportReason)}
              className="w-full rounded-2xl bg-white/75 dark:bg-slate-900/75 px-4 py-3 text-sm font-semibold text-slate-900 dark:text-white border border-slate-900/12 dark:border-white/15 focus:outline-none focus:border-rose-500"
            >
              <option value="scam">{t.reportReasonScam}</option>
              <option value="spam">{t.reportReasonSpam}</option>
              <option value="wrong_price">{t.reportReasonWrongPrice}</option>
              <option value="prohibited">{t.reportReasonProhibited}</option>
              <option value="other">{t.reportReasonOther}</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="report-details" className="block text-xs font-bold text-slate-700 dark:text-slate-200">
              {t.reportDetailsLabel}
            </label>
            <textarea
              id="report-details"
              rows={3}
              required
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder={t.reportDetailsPlaceholder}
              className="w-full rounded-2xl bg-white/75 dark:bg-slate-900/65 px-4 py-3 text-sm text-slate-900 dark:text-white border border-slate-900/12 dark:border-white/15 focus:outline-none focus:border-rose-500 resize-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-rose-600 py-3 text-sm font-extrabold text-white shadow-md hover:bg-rose-700 disabled:opacity-60 cursor-pointer"
          >
            <Flag className="h-4 w-4" />
            <span>{t.reportSubmitBtn}</span>
          </button>
        </form>
      )}
    </MorphModal>
  );
}
