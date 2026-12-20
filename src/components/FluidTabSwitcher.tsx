import { motion } from 'framer-motion';
import { ArrowLeftRight, Gift, LayoutGrid, ShoppingBag } from 'lucide-react';
import type { ListingType } from '../types/marketplace';
import { useLanguage } from '../context/LanguageContext';

export type FeedTab = 'all' | ListingType;

interface FluidTabSwitcherProps {
  value: 'all' | 'sale' | 'exchange' | 'free';
  onChange: (next: 'all' | 'sale' | 'exchange' | 'free') => void;
  counts: Record<'all' | 'sale' | 'exchange' | 'free', number>;
}

export function FluidTabSwitcher({ value, onChange, counts }: FluidTabSwitcherProps) {
  const { t } = useLanguage();

  const tabs: Array<{
    id: 'all' | 'sale' | 'exchange' | 'free';
    label: string;
    icon: React.ReactNode;
  }> = [
    { id: 'all', label: t.tabAll, icon: <LayoutGrid className="h-4 w-4" /> },
    { id: 'sale', label: t.tabSale, icon: <ShoppingBag className="h-4 w-4" /> },
    { id: 'exchange', label: t.tabExchange, icon: <ArrowLeftRight className="h-4 w-4" /> },
    { id: 'free', label: t.tabFree, icon: <Gift className="h-4 w-4" /> },
  ];

  return (
    <div
      role="tablist"
      aria-label={t.latestTitle}
      className="liquid-glass inline-flex max-w-full items-center gap-1 overflow-x-auto no-scrollbar rounded-full p-1.5"
    >
      {tabs.map((tab) => {
        const active = value === tab.id;
        return (
          <button
            key={tab.id}
            role="tab"
            type="button"
            aria-selected={active}
            onClick={() => onChange(tab.id)}
            className={`relative flex shrink-0 items-center gap-1.5 rounded-full px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
              active
                ? 'text-white'
                : 'text-slate-700 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white'
            }`}
          >
            {active && (
              <motion.span
                layoutId="fluidTabIndicator"
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                className={`absolute inset-0 rounded-full shadow-md ${
                  tab.id === 'exchange'
                    ? 'bg-amber-600 shadow-amber-600/25'
                    : tab.id === 'free'
                    ? 'bg-teal-600 shadow-teal-600/25'
                    : 'bg-emerald-600 shadow-emerald-600/25'
                }`}
              />
            )}
            <span className="relative z-10 flex items-center gap-1.5">
              {tab.icon}
              <span className="whitespace-nowrap">{tab.label}</span>
              <span
                className={`font-num rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                  active
                    ? 'bg-white/25 text-white'
                    : 'bg-slate-900/6 dark:bg-white/10 text-slate-600 dark:text-slate-300'
                }`}
              >
                {counts[tab.id]}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
