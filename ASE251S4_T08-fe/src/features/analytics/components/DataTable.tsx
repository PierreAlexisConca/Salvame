import type { ReactNode } from 'react';

export interface Column<T> {
  key: string;
  label: string;
  render: (row: T) => ReactNode;
  align?: 'left' | 'right';
}

interface DataTableProps<T> {
  columns: Column<T>[];
  rows: T[];
  maxRows?: number;
  rowKey?: (row: T, index: number) => string;
}

const getRowKey = <T,>(row: T, index: number, customKey?: (row: T, index: number) => string): string => {
  if (customKey) return customKey(row, index);
  if (typeof row === 'object' && row !== null) {
    const record = row as Record<string, unknown>;
    const candidate =
      record['id'] ??
      record['codigo'] ??
      record['productId'] ??
      record['customerId'] ??
      record['agrochemicalId'] ??
      record['applicationNumber'] ??
      record['fabricante'] ??
      record['categoria'] ??
      record['ingredienteActivo'] ??
      record['fieldName'] ??
      record['nombreComercial'] ??
      record['producto'] ??
      record['origen'] ??
      record['pais'];
    if (candidate !== undefined && candidate !== null && String(candidate).trim() !== '') {
      return `${String(candidate)}-${index}`;
    }
  }
  return `table-row-${index}`;
};

export function DataTable<T>({ columns, rows, maxRows = 8, rowKey }: DataTableProps<T>) {
  const visible = rows.slice(0, maxRows);

  return (
    <div className="overflow-x-auto -mx-1">
      <table className="w-full text-left text-xs">
        <thead>
          <tr className="border-b border-slate-800">
            {columns.map((column) => (
              <th
                key={column.key}
                scope="col"
                className={`px-2 py-2 font-semibold uppercase tracking-wide text-slate-500 ${
                  column.align === 'right' ? 'text-right' : 'text-left'
                }`}
              >
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {visible.map((row, index) => (
            <tr
              key={getRowKey(row, index, rowKey)}
              className="border-b border-slate-800/60 last:border-0 hover:bg-slate-800/30 transition-colors"
            >
              {columns.map((column) => (
                <td
                  key={column.key}
                  className={`px-2 py-2.5 text-slate-300 ${
                    column.align === 'right' ? 'text-right tabular-nums' : ''
                  }`}
                >
                  {column.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length > maxRows && (
        <p className="pt-2 text-[11px] text-slate-500">
          Mostrando {maxRows} de {rows.length} registros.
        </p>
      )}
    </div>
  );
}

export default DataTable;
