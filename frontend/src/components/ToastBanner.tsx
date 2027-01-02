import { X, CheckCircle2, Info, AlertCircle } from 'lucide-react';
import { ToastMessage } from '../types';

interface ToastBannerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export function ToastBanner({ toasts, onDismiss }: ToastBannerProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="no-print fixed bottom-6 right-6 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none"
    >
      {toasts.map((toast) => {
        const Icon =
          toast.tone === 'success'
            ? CheckCircle2
            : toast.tone === 'error'
              ? AlertCircle
              : Info;
        const toneClasses =
          toast.tone === 'success'
            ? 'bg-surface-container border-success/40 border-l-4 border-l-success text-on-success-container'
            : toast.tone === 'error'
              ? 'bg-surface-container border-error/40 border-l-4 border-l-error text-on-error-container'
              : 'bg-surface-container border-brass-astrolabe/60 border-l-4 border-l-brass-astrolabe text-primary';

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto animate-editorial-in flex items-start gap-3 px-4 py-3.5 rounded-2xl border shadow-xl shadow-ocean-atlas/12 text-[13px] font-medium ${toneClasses}`}
          >
            <Icon className="w-4 h-4 shrink-0 mt-0.5" />
            <span className="flex-1 leading-snug">{toast.text}</span>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
              className="opacity-60 hover:opacity-100 shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
