import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import type { ToastNotification } from '../types/toast';

interface ToastProps {
  notification?: ToastNotification;
  message?: string | null;
  type?: 'success' | 'error' | 'info';
  onClose: () => void;
}

export const Toast = ({ notification, message, type = 'info', onClose }: ToastProps) => {
  const activeMessage = notification ? notification.message : message;
  const activeType = notification ? notification.type : type;

  if (!activeMessage) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-6 right-6 z-50 flex items-center gap-3 px-4 py-3 rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl animate-fade-in"
    >
      {activeType === 'success' && <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />}
      {activeType === 'error' && <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />}
      {activeType === 'info' && <Info className="w-5 h-5 text-sky-400 shrink-0" />}
      <span className="text-sm text-slate-200">{activeMessage}</span>
      <button
        type="button"
        onClick={onClose}
        className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors"
        aria-label="Cerrar notificación"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};

export default Toast;
