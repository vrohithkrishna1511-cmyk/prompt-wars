import React, { createContext, useCallback, useContext, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, AlertTriangle, Info, X } from 'lucide-react';

type ToastVariant = 'success' | 'error' | 'info' | 'warning';

interface Toast {
  id: string;
  title: string;
  description?: string;
  variant: ToastVariant;
}

interface ToastContextValue {
  addToast: (toast: Omit<Toast, 'id'>) => void;
}

const ToastContext = createContext<ToastContextValue>({ addToast: () => {} });

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (toast: Omit<Toast, 'id'>) => {
      const id = `${Date.now()}-${Math.random()}`;
      setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
      setTimeout(() => removeToast(id), 4500);
    },
    [removeToast]
  );

  return (
    <ToastContext.Provider value={{ addToast }}>
      {children}
      <div className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0">
        <AnimatePresence>
          {toasts.map((t) => {
            const Icon =
              t.variant === 'success'
                ? CheckCircle2
                : t.variant === 'error' || t.variant === 'warning'
                ? AlertTriangle
                : Info;
            const badgeBg =
              t.variant === 'success'
                ? 'bg-[#C7F464] text-[#202020]'
                : t.variant === 'error'
                ? 'bg-[#F0445E] text-white'
                : t.variant === 'warning'
                ? 'bg-[#FF6B35] text-white'
                : 'bg-[#3155D9] text-white';

            return (
              <motion.div
                key={t.id}
                initial={{ opacity: 0, y: 16, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 12, scale: 0.96 }}
                className="pointer-events-auto bg-white dark:bg-[#221E1A] rounded-2xl p-3.5 flex items-start gap-3 border-2 border-[#202020] dark:border-[#E8DCCB] shadow-brutalSm"
              >
                <div className={`p-1.5 rounded-lg shrink-0 ${badgeBg}`}>
                  <Icon className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-[#202020] dark:text-[#FFF4E5]">{t.title}</p>
                  {t.description && (
                    <p className="text-xs text-[#77716B] dark:text-[#B8AEA4] mt-0.5 leading-relaxed">
                      {t.description}
                    </p>
                  )}
                </div>
                <button
                  onClick={() => removeToast(t.id)}
                  className="text-[#77716B] hover:text-[#202020] dark:hover:text-white transition-colors"
                  aria-label="Close notification"
                >
                  <X className="w-4 h-4" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
