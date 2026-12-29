import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function ToastContainer() {
  const { toasts, dismissToast } = useApp();

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2.5 w-[min(360px,calc(100vw-2rem))]"
      aria-live="polite"
      aria-atomic="false"
    >
      {toasts.map((toast) => {
        const bg =
          toast.type === 'success'
            ? 'bg-[#B8F36A] text-[#111111]'
            : toast.type === 'error'
              ? 'bg-[#FFE4E1] text-[#111111]'
              : toast.type === 'warning'
                ? 'bg-[#FFE14D] text-[#111111]'
                : 'bg-[#FFFFFF] text-[#111111]';

        const Icon =
          toast.type === 'success'
            ? CheckCircle2
            : toast.type === 'error'
              ? AlertCircle
              : toast.type === 'warning'
                ? AlertTriangle
                : Info;

        return (
          <div
            key={toast.id}
            role="status"
            className={`${bg} border-[2.5px] border-[#111111] rounded-[4px] shadow-[4px_4px_0px_#111111] p-3.5 flex items-start gap-3`}
          >
            <Icon className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="font-display font-bold text-sm leading-snug">{toast.title}</p>
              {toast.description && (
                <p className="text-xs mt-0.5 opacity-90 leading-relaxed">{toast.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="p-1 hover:bg-black/10 rounded-[3px] shrink-0 cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
