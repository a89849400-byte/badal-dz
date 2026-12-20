import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

interface MorphModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  size?: 'md' | 'lg' | 'xl';
  children: React.ReactNode;
}

const SIZE_CLASSES = {
  md: 'md:max-w-xl',
  lg: 'md:max-w-3xl',
  xl: 'md:max-w-5xl',
};

export function MorphModal({
  open,
  onClose,
  title,
  size = 'lg',
  children,
}: MorphModalProps) {
  const { t } = useLanguage();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={title}
          className="fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-6"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-950/45 dark:bg-black/65 backdrop-blur-sm overscroll-contain-strict"
          />

          {/* Morphing Sheet (mobile) / Centered Frosted Modal (desktop) */}
          <motion.div
            initial={{ opacity: 0, y: 48, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 36, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 360, damping: 32 }}
            className={`liquid-glass-strong relative z-10 flex max-h-[92svh] w-full flex-col overflow-hidden rounded-t-[2rem] md:rounded-[2rem] ${SIZE_CLASSES[size]} shadow-2xl`}
          >
            {/* Mobile grabber */}
            <div className="flex justify-center pt-2.5 pb-1 md:hidden">
              <div className="h-1.5 w-12 rounded-full bg-slate-400/50 dark:bg-slate-500/50" />
            </div>

            {title !== undefined && (
              <div className="flex items-center justify-between border-b border-slate-900/8 dark:border-white/10 px-5 py-3.5 sm:px-6">
                <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white truncate">
                  {title}
                </h2>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label={t.close}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full liquid-glass-subtle text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white transition-colors cursor-pointer"
                >
                  <X className="h-4.5 w-4.5" />
                </button>
              </div>
            )}

            {title === undefined && (
              <button
                type="button"
                onClick={onClose}
                aria-label={t.close}
                className="absolute top-3.5 end-3.5 z-20 flex h-9 w-9 items-center justify-center rounded-full liquid-glass-strong text-slate-700 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white transition-colors cursor-pointer"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            )}

            <div className="overscroll-contain-strict overflow-y-auto flex-1">
              {children}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
