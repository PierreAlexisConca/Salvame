import { Filter, RotateCcw, Search } from 'lucide-react';
import {
  AGROCHEMICAL_CATEGORIES,
  APPLICATION_STATUSES,
  type AnalyticsFilters as Filters,
} from '../types';

interface AnalyticsFiltersProps {
  value: Filters;
  onChange: (next: Filters) => void;
  onApply: () => void;
  onReset: () => void;
  validationError: string | null;
  showCategory?: boolean;
  showStatus?: boolean;
  showField?: boolean;
  statusOptions?: readonly string[];
}

const fieldClass =
  'w-full rounded-lg bg-slate-950/60 border border-slate-700 px-3 py-2 text-sm text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-emerald-500/60 focus:ring-1 focus:ring-emerald-500/30';
const labelClass = 'block text-[11px] font-semibold uppercase tracking-wide text-slate-400 mb-1.5';

export const AnalyticsFilters = ({
  value,
  onChange,
  onApply,
  onReset,
  validationError,
  showCategory = false,
  showStatus = false,
  showField = false,
  statusOptions = APPLICATION_STATUSES,
}: AnalyticsFiltersProps) => {
  const set = (key: string, fieldValue: unknown) => {
    const next = { ...value, [key]: fieldValue };
    if (key === 'year' || key === 'anio') {
      next.year = fieldValue as number | '';
      next.anio = fieldValue as number | '';
    } else if (key === 'month' || key === 'mes') {
      next.month = fieldValue as number | '';
      next.mes = fieldValue as number | '';
    } else if (key === 'fromDate' || key === 'fechaDesde') {
      next.fromDate = fieldValue as string;
      next.fechaDesde = fieldValue as string;
    } else if (key === 'toDate' || key === 'fechaHasta') {
      next.toDate = fieldValue as string;
      next.fechaHasta = fieldValue as string;
    } else if (key === 'category' || key === 'categoria') {
      next.category = fieldValue as string;
      next.categoria = fieldValue as string;
    } else if (key === 'status' || key === 'estado') {
      next.status = fieldValue as string;
      next.estado = fieldValue as string;
    } else if (key === 'fieldName' || key === 'campoNombre') {
      next.fieldName = fieldValue as string;
      next.campoNombre = fieldValue as string;
    }
    onChange(next as Filters);
  };

  return (
    <section className="glass-card rounded-2xl border border-slate-800 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-emerald-400" />
          <h2 className="text-sm font-semibold text-white uppercase tracking-wide">
            Filtros dinámicos
          </h2>
        </div>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-emerald-400 transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Limpiar filtros
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
        <div>
          <label className={labelClass} htmlFor="analytics-anio">Año</label>
          <input
            id="analytics-anio"
            type="number"
            min={1900}
            max={2100}
            value={value.year !== '' ? value.year : value.anio}
            onChange={(event) =>
              set('year', event.target.value === '' ? '' : Number(event.target.value))
            }
            placeholder="2026"
            className={fieldClass}
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="analytics-mes">Mes</label>
          <select
            id="analytics-mes"
            value={value.month !== '' ? value.month : value.mes}
            onChange={(event) =>
              set('month', event.target.value === '' ? '' : Number(event.target.value))
            }
            className={fieldClass}
          >
            <option value="">Todos</option>
            {Array.from({ length: 12 }, (_, index) => index + 1).map((month) => (
              <option key={month} value={month}>
                {String(month).padStart(2, '0')}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className={labelClass} htmlFor="analytics-desde">Desde</label>
          <input
            id="analytics-desde"
            type="date"
            value={value.fromDate || value.fechaDesde}
            onChange={(event) => set('fromDate', event.target.value)}
            className={fieldClass}
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="analytics-hasta">Hasta</label>
          <input
            id="analytics-hasta"
            type="date"
            value={value.toDate || value.fechaHasta}
            onChange={(event) => set('toDate', event.target.value)}
            className={fieldClass}
          />
        </div>

        {showCategory && (
          <div>
            <label className={labelClass} htmlFor="analytics-categoria">Categoría</label>
            <select
              id="analytics-categoria"
              value={value.category || value.categoria}
              onChange={(event) => set('category', event.target.value)}
              className={fieldClass}
            >
              <option value="">Todas</option>
              {AGROCHEMICAL_CATEGORIES.map((category) => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>
          </div>
        )}

        {showStatus && (
          <div>
            <label className={labelClass} htmlFor="analytics-estado">Estado</label>
            <select
              id="analytics-estado"
              value={value.status || value.estado}
              onChange={(event) => set('status', event.target.value)}
              className={fieldClass}
            >
              <option value="">Todos</option>
              {statusOptions.map((status) => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>
        )}

        {showField && (
          <div className="col-span-2 md:col-span-3 lg:col-span-4">
            <label className={labelClass} htmlFor="analytics-campo">Campo / parcela</label>
            <input
              id="analytics-campo"
              type="text"
              maxLength={150}
              value={value.fieldName || value.campoNombre}
              onChange={(event) => set('fieldName', event.target.value)}
              placeholder="Ej. Campo Norte"
              className={fieldClass}
            />
          </div>
        )}
      </div>

      {validationError && (
        <p role="alert" className="mt-3 text-xs text-rose-400">{validationError}</p>
      )}

      <div className="mt-4 flex justify-end">
        <button
          type="button"
          onClick={onApply}
          disabled={Boolean(validationError)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-semibold shadow-lg shadow-emerald-950/30 transition-colors"
        >
          <Search className="w-4 h-4" />
          Aplicar filtros
        </button>
      </div>
    </section>
  );
};

export default AnalyticsFilters;
