import { useState } from 'react';
import { Megaphone, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useMarketplace } from '../context/MarketplaceContext';

export function AnnouncementBanner() {
  const { pick } = useLanguage();
  const { platformSettings } = useMarketplace();
  const [dismissed, setDismissed] = useState(false);

  if (!platformSettings.announcementActive || dismissed) return null;
  const text = pick(platformSettings.announcementAr, platformSettings.announcementFr);
  if (!text) return null;

  return (
    <div className="px-3 pt-20 sm:px-5 sm:pt-22">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/14 backdrop-blur-md px-4 py-2.5 text-xs sm:text-sm font-bold text-amber-950 dark:text-amber-100 shadow-xs">
        <div className="flex items-center gap-2 min-w-0">
          <Megaphone className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <span className="truncate sm:whitespace-normal">{text}</span>
        </div>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Dismiss"
          className="shrink-0 rounded-full p-1 hover:bg-amber-950/10 dark:hover:bg-white/10 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
