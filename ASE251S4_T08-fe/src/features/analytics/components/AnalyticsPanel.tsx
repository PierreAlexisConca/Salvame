import type { ReactNode } from 'react';
import { AlertCircle, Inbox, RefreshCw } from 'lucide-react';

interface AnalyticsPanelProps {
  title: string;
  subtitle?: string;
  loading: boolean;
  error: string | null;
  isEmpty: boolean;
  onRetry: () => void;
  children: ReactNode;
}

export const AnalyticsPanel = ({
  title,
  subtitle,
  loading,
  error,
  isEmpty,
  onRetry,
  children,
}: AnalyticsPanelProps) => (
  <section className="glass-card rounded-2xl border border-slate-800 p-5 sm:p-6 flex flex-col min-w-0">
    <header className="flex items-start justify-between gap-3 mb-5">
      <div className="min-w-0">
        <h3 className="text-sm font-semibold text-white uppercase tracking-wide">{title}</h3>
        {subtitle && <p className="text-xs text-slate-500 mt-1">{subtitle}</p>}
      </div>
      <button
        type="button"
        onClick={onRetry}
        title="Volver a consultar este indicador"
        aria-label={`Actualizar ${title}`}
        className="shrink-0 p-2 rounded-lg text-slate-400 hover:text-emerald-400 hover:bg-slate-800 transition-colors"
      >
        <RefreshCw className="w-4 h-4" />
      </button>
    </header>

    {loading ? (
      <div className="space-y-3 animate-pulse" aria-label="Cargando indicador">
        {[70, 45, 88, 60].map((width) => (
          <div key={width} className="h-7 rounded-lg bg-slate-800/70" style={{ width: `${width}%` }} />
        ))}
      </div>
    ) : error ? (
      <div className="rounded-xl border border-rose-500/25 bg-rose-500/5 p-5 text-center space-y-2">
        <AlertCircle className="w-6 h-6 text-rose-400 mx-auto" />
        <p className="text-sm text-rose-200">{error}</p>
        <button
          type="button"
          onClick={onRetry}
          className="text-xs font-semibold text-rose-300 hover:underline"
        >
          Reintentar
        </button>
      </div>
    ) : isEmpty ? (
      <div className="rounded-xl border border-slate-700/60 bg-slate-900/40 p-6 text-center space-y-2">
        <Inbox className="w-6 h-6 text-slate-500 mx-auto" />
        <p className="text-sm text-slate-400">Sin datos para los filtros seleccionados.</p>
      </div>
    ) : (
      children
    )}
  </section>
);

export default AnalyticsPanel;
