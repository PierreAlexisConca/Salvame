export interface BarDatum {
  id?: string;
  label: string;
  value: number;
  display?: string;
}

interface BarChartProps {
  data: BarDatum[];
  maxBars?: number;
  unit?: string;
}

/** Gráfico de barras horizontal en SVG/CSS puro, sin dependencias externas. */
export const BarChart = ({ data, maxBars = 8, unit = '' }: BarChartProps) => {
  const rows = data.slice(0, maxBars);
  const safeValues = rows.map((row) => (Number.isFinite(row.value) ? Math.abs(row.value) : 0));
  const max = Math.max(...safeValues, 1);

  return (
    <div className="space-y-3">
      {rows.map((row, index) => {
        const numericValue = Number.isFinite(row.value) ? row.value : 0;
        const width = Math.max((Math.abs(numericValue) / max) * 100, 2);
        const uniqueKey = row.id ?? `${row.label}-${index}`;
        return (
          <div key={uniqueKey} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1">
            <div className="min-w-0">
              <p className="text-xs text-slate-300 truncate" title={row.label}>
                {row.label}
              </p>
              <div className="mt-1 h-2 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-600 to-teal-400 transition-all duration-500"
                  style={{ width: `${width}%` }}
                />
              </div>
            </div>
            <span className="text-xs font-semibold text-emerald-300 tabular-nums whitespace-nowrap self-start">
              {row.display ?? `${numericValue}${unit}`}
            </span>
          </div>
        );
      })}
    </div>
  );
};

export default BarChart;
