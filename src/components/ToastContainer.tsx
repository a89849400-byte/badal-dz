import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Info, X } from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';

export function ToastContainer() {
  const { toasts, dismissToast } = useMarketplace();

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-5 start-1/2 z-50 flex w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 rtl:translate-x-1/2 flex-col items-center gap-2"
    >
      <AnimatePresence mode="popLayout">
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 20, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 420, damping: 30 }}
            className="liquid-glass-strong pointer-events-auto flex w-full items-center gap-2.5 rounded-2xl px-4 py-3 text-sm font-semibold text-slate-900 dark:text-slate-100 shadow-xl"
          >
            {toast.tone === 'emerald' ? (
              <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <Info
                className={`h-4.5 w-4.5 shrink-0 ${
                  toast.tone === 'amber'
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              />
            )}
            <span className="flex-1">{toast.message}</span>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss"
              className="rounded-full p-1 text-slate-500 hover:bg-slate-900/5 dark:hover:bg-white/10 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
