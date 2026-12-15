import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, X } from 'lucide-react';

interface ConfirmModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  tone?: 'danger' | 'indigo';
  details?: React.ReactNode;
  onConfirm: () => void;
  onClose: () => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = 'Keep As Is',
  tone = 'danger',
  details,
  onConfirm,
  onClose,
}) => {
  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/45 backdrop-blur-xs"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 w-full max-w-md rounded-2xl border border-[#e6e3dc] bg-white p-6 shadow-2xl dark:border-zinc-800 dark:bg-[#141418]"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-[#881337] dark:bg-rose-950/50 dark:text-rose-400">
                  <AlertTriangle className="h-5 w-5" />
                </div>
                <h2
                  id="confirm-modal-title"
                  className="font-display text-lg font-bold text-[#141519] dark:text-white"
                >
                  {title}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-1.5 text-[#575b66] transition hover:bg-[#f6f5f2] dark:hover:bg-zinc-800"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-3 text-sm leading-relaxed text-[#575b66] dark:text-zinc-300">
              {description}
            </p>

            {details && <div className="mt-4">{details}</div>}

            <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center justify-center rounded-full border border-[#e6e3dc] bg-white px-4 py-2 text-xs font-semibold text-[#141519] transition hover:bg-[#f6f5f2] dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
              >
                {cancelLabel}
              </button>
              <button
                type="button"
                onClick={() => {
                  onConfirm();
                  onClose();
                }}
                className={`inline-flex items-center justify-center rounded-full px-5 py-2 text-xs font-semibold text-white transition ${
                  tone === 'danger'
                    ? 'bg-[#881337] hover:bg-rose-950'
                    : 'bg-[#141519] hover:bg-zinc-800 dark:bg-white dark:text-[#141519]'
                }`}
              >
                {confirmLabel}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
