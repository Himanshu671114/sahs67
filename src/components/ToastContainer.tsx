import React from 'react';
import { CheckCircle2, Info, AlertTriangle, X } from 'lucide-react';
import { ToastItem } from '../types/chat';

interface ToastContainerProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

export const ToastContainer: React.FC<ToastContainerProps> = ({
  toasts,
  onDismiss,
}) => {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className="fixed bottom-4 right-4 z-[70] flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] sm:w-auto pointer-events-none"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role="status"
          className="pointer-events-auto flex items-start gap-3 rounded-xl bg-[#1E1F22] border border-white/[0.08] px-4 py-3 shadow-2xl animate-toast-in"
        >
          {toast.variant === 'success' && (
            <CheckCircle2 className="h-5 w-5 text-[#23A55A] shrink-0 mt-0.5" />
          )}
          {toast.variant === 'info' && (
            <Info className="h-5 w-5 text-[#5865F2] shrink-0 mt-0.5" />
          )}
          {toast.variant === 'error' && (
            <AlertTriangle className="h-5 w-5 text-[#F23F43] shrink-0 mt-0.5" />
          )}

          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-[#F2F3F5]">{toast.title}</p>
            {toast.description && (
              <p className="text-xs text-[#949BA4] mt-0.5">{toast.description}</p>
            )}
          </div>

          <button
            type="button"
            onClick={() => onDismiss(toast.id)}
            aria-label="Dismiss notification"
            className="text-[#949BA4] hover:text-[#F2F3F5] p-1 rounded-md hover:bg-white/[0.06] transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
};
