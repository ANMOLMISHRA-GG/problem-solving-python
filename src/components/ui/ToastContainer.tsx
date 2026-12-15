import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useSkillSwap } from '../../context/SkillSwapContext';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useSkillSwap();

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => {
          const isSuccess = toast.type === 'success';
          const isError = toast.type === 'error';

          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 380, damping: 28 }}
              className="pointer-events-auto flex items-start gap-3 rounded-2xl border border-[#e6e3dc] bg-white/95 p-3.5 text-[#141519] shadow-xl backdrop-blur-xl dark:border-zinc-800 dark:bg-[#141418]/95 dark:text-zinc-100"
            >
              <div className="mt-0.5 shrink-0">
                {isSuccess ? (
                  <CheckCircle2 className="h-5 w-5 text-[#141519] dark:text-zinc-100" />
                ) : isError ? (
                  <AlertCircle className="h-5 w-5 text-[#881337] dark:text-rose-400" />
                ) : (
                  <Info className="h-5 w-5 text-[#575b66] dark:text-zinc-400" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold leading-tight">{toast.title}</p>
                {toast.description && (
                  <p className="mt-1 text-xs leading-relaxed text-[#575b66] dark:text-zinc-400">
                    {toast.description}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                className="shrink-0 rounded-lg p-1 text-[#575b66] transition hover:bg-[#f6f5f2] dark:hover:bg-zinc-800"
                aria-label="Dismiss notification"
              >
                <X className="h-4 w-4" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
};
