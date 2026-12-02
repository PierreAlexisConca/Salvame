import { useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  Boxes,
  Users,
  FlaskConical,
  LayoutDashboard,
  PackageCheck,
  ShoppingCart,
  TriangleAlert,
} from 'lucide-react';
import { analyticsApi } from '../api/analyticsApi';
import { useAnalytics } from '../hooks/useAnalytics';
import { AnalyticsFilters as FiltersPanel } from '../components/AnalyticsFilters';
import { AnalyticsPanel } from '../components/AnalyticsPanel';
import { BarChart } from '../components/BarChart';
import { DataTable, type Column } from '../components/DataTable';
import { MetricCard } from '../components/MetricCard';
import {
  EMPTY_ANALYTICS_FILTERS,
  type AnalyticsFilters,
  type ApplicationEfficiency,
  type ClientCountry,
  type InventoryRotation,
  type OrderByClient,
  type ProductCategorySummary,
  type ProductOrigin,
  type RestockAlert,
  type StockMovement,
  type TopClientPotential,
  type TopStockProduct,
} from '../types';
import { formatCurrency, formatNumber, formatPercent } from '../utils/format';
import { buildParams, validateFilters } from '../utils/params';

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

const countryColumns: Column<ClientCountry>[] = [
  { key: 'pais', label: 'País', render: (row) => row.pais },
  {
    key: 'clientes',
    label: 'Clientes',
    align: 'right',
    render: (row) => formatNumber(row.totalClientes),
  },
];

const categoryColumns: Column<ProductCategorySummary>[] = [
  { key: 'categoria', label: 'Categoría', render: (row) => row.categoria },
  {
    key: 'productos',
    label: 'Productos',
    align: 'right',
    render: (row) => formatNumber(row.totalProductos),
  },
  {
    key: 'stock',
    label: 'Stock',
    align: 'right',
    render: (row) => formatNumber(row.stockTotal),
  },
  {
    key: 'valor',
    label: 'Valor',
    align: 'right',
    render: (row) => formatCurrency(row.valorTotalInventario),
  },
  {
    key: 'bajo',
    label: 'Stock bajo',
    align: 'right',
    render: (row) => formatNumber(row.productosStockBajo),
  },
];

const topStockColumns: Column<TopStockProduct>[] = [
  { key: 'ranking', label: '#', render: (row) => formatNumber(row.ranking) },
  { key: 'producto', label: 'Producto', render: (row) => row.nombre || '—' },
  { key: 'origen', label: 'Origen', render: (row) => row.origen || '—' },
  {
    key: 'valor',
    label: 'Valor stock',
    align: 'right',
    render: (row) => formatCurrency(row.valorStock),
  },
  {
    key: 'participacion',
    label: 'Participación',
    align: 'right',
    render: (row) => formatPercent(row.participacion),
  },
];

const alertColumns: Column<RestockAlert>[] = [
  { key: 'producto', label: 'Producto', render: (row) => row.nombre || '—' },
  { key: 'codigo', label: 'Código', render: (row) => row.codigo || '—' },
  {
    key: 'actual',
    label: 'Actual',
    align: 'right',
    render: (row) => formatNumber(row.stockActual),
  },
  {
    key: 'minimo',
    label: 'Mínimo',
    align: 'right',
    render: (row) => formatNumber(row.stockMinimo),
  },
  {
    key: 'riesgo',
    label: 'Riesgo',
    render: (row) => row.nivelRiesgo || '—',
  },
];

const rotationColumns: Column<InventoryRotation>[] = [
  { key: 'producto', label: 'Producto', render: (row) => row.nombre || '—' },
  {
    key: 'salidas',
    label: 'Salidas',
    align: 'right',
    render: (row) => formatNumber(row.salidas90Dias),
  },
  {
    key: 'rotacion',
    label: 'Rotación',
    align: 'right',
    render: (row) => formatNumber(row.rotacion),
  },
  {
    key: 'clasificacion',
    label: 'Clasificación',
    render: (row) => row.clasificacionRotacion || '—',
  },
];

const movementColumns: Column<StockMovement>[] = [
  { key: 'producto', label: 'Producto', render: (row) => row.producto || '—' },
  {
    key: 'entradas',
    label: 'Entradas',
    align: 'right',
    render: (row) => formatNumber(row.entradas),
  },
  {
    key: 'salidas',
    label: 'Salidas',
    align: 'right',
    render: (row) => formatNumber(row.salidas),
  },
  {
    key: 'neto',
    label: 'Valor neto',
    align: 'right',
    render: (row) => formatCurrency(row.valorNeto),
  },
  {
    key: 'balance',
    label: 'Balance',
    render: (row) => row.estadoBalance || '—',
  },
];

const orderColumns: Column<OrderByClient>[] = [
  { key: 'cliente', label: 'Cliente', render: (row) => row.cliente || row.customerId },
  {
    key: 'pedidos',
    label: 'Pedidos',
    align: 'right',
    render: (row) => formatNumber(row.totalPedidos),
  },
  {
    key: 'monto',
    label: 'Monto',
    align: 'right',
    render: (row) => formatCurrency(row.montoTotal),
  },
  {
    key: 'cumplimiento',
    label: 'Cumplimiento',
    align: 'right',
    render: (row) => formatPercent(row.tasaCumplimiento),
  },
];

const efficiencyColumns: Column<ApplicationEfficiency>[] = [
  { key: 'categoria', label: 'Categoría', render: (row) => row.category },
  {
    key: 'aplicaciones',
    label: 'Aplicaciones',
    align: 'right',
    render: (row) => formatNumber(row.numeroAplicaciones),
  },
  {
    key: 'hectareas',
    label: 'Hectáreas',
    align: 'right',
    render: (row) => formatNumber(row.hectareasTotales),
  },
  {
    key: 'costo',
    label: 'Costo total',
    align: 'right',
    render: (row) => formatCurrency(row.costoTotal),
  },
];

const topClientColumns: Column<TopClientPotential>[] = [
  { key: 'cliente', label: 'Cliente', render: (row) => row.cliente || row.customerId || '—' },
  { key: 'segmento', label: 'Segmento', render: (row) => row.segmentoPotencial || '—' },
  {
    key: 'pedidos',
    label: 'Pedidos',
    align: 'right',
    render: (row) => formatNumber(row.totalPedidos),
  },
  {
    key: 'monto',
    label: 'Comprado',
    align: 'right',
    render: (row) => formatCurrency(row.montoTotalComprado),
  },
];

const originColumns: Column<ProductOrigin>[] = [
  { key: 'origen', label: 'Origen', render: (row) => row.origen },
  {
    key: 'productos',
    label: 'Productos',
    align: 'right',
    render: (row) => formatNumber(row.totalProductos),
  },
  {
    key: 'stock',
    label: 'Stock',
    align: 'right',
    render: (row) => formatNumber(row.stockTotal),
  },
  {
    key: 'valor',
    label: 'Valor',
    align: 'right',
    render: (row) => formatCurrency(row.valorTotalStock),
  },
];

type DashboardSection = 'general' | 'clients' | 'products';

const resolveDashboardMeta = (pathname: string): { section: DashboardSection; title: string; subtitle: string; badge: string } => {
  if (pathname.startsWith('/dashboard/clients')) {
    return {
      section: 'clients',
      badge: 'Analítica de Cartera',
      title: 'Dashboard de Clientes',
      subtitle: 'KPIs de cartera, distribución geográfica, potencial comercial y pedidos por cliente.',
    };
  }
  if (pathname.startsWith('/dashboard/products')) {
    return {
      section: 'products',
      badge: 'Analítica de Inventario',
      title: 'Dashboard de Productos',
      subtitle: 'Resumen por categoría, origen, alertas de reabastecimiento, rotación y movimientos.',
    };
  }
  return {
    section: 'general',
    badge: 'Consolidado multi-sección',
    title: 'Dashboard General',
    subtitle: 'KPIs de clientes, productos, inventario, pedidos y aplicaciones obtenidos del backend analítico.',
  };
};

export const GeneralDashboardPage = () => {
  const { pathname } = useLocation();
  const { section, badge, title, subtitle } = resolveDashboardMeta(pathname);
  const showClients = section === 'general' || section === 'clients';
  const showProducts = section === 'general' || section === 'products';

  const [draft, setDraft] = useState<AnalyticsFilters>(EMPTY_ANALYTICS_FILTERS);
  const [applied, setApplied] = useState<AnalyticsFilters>(EMPTY_ANALYTICS_FILTERS);
  const validationError = validateFilters(draft);
  const periodParams = useMemo(() => buildParams(applied, { period: true }), [applied]);

  const kpis = useAnalytics(analyticsApi.getClientKpis, {}, { enabled: showClients, debounceMs: 0 });
  const countries = useAnalytics(analyticsApi.getClientCountries, {}, { enabled: showClients, debounceMs: 0 });
  const topClients = useAnalytics(analyticsApi.getTopClients, periodParams, { enabled: section === 'clients' });
  const orders = useAnalytics(analyticsApi.getOrdersByClient, periodParams, { enabled: showClients });

  const categories = useAnalytics(analyticsApi.getProductCategories, {}, { enabled: showProducts, debounceMs: 0 });
  const topStock = useAnalytics(analyticsApi.getTopStockProducts, {}, { enabled: showProducts, debounceMs: 0 });
  const alerts = useAnalytics(analyticsApi.getRestockAlerts, {}, { enabled: showProducts, debounceMs: 0 });
  const origins = useAnalytics(analyticsApi.getProductOrigins, {}, { enabled: section === 'products', debounceMs: 0 });
  const rotation = useAnalytics(analyticsApi.getInventoryRotation, periodParams, { enabled: showProducts });
  const movements = useAnalytics(analyticsApi.getStockMovements, periodParams, { enabled: showProducts });

  const efficiency = useAnalytics(analyticsApi.getEfficiency, periodParams, { enabled: section === 'general' });

  const totalProducts = sum(categories.data.map((row) => row.totalProductos));
  const inventoryValue = sum(categories.data.map((row) => row.valorTotalInventario));
  const stockAlerts = sum(categories.data.map((row) => row.productosStockBajo));
  const ordersTotal = sum(orders.data.map((row) => row.montoTotal));
  const averageRotation = rotation.data.length
    ? sum(rotation.data.map((row) => row.rotacion ?? 0)) / rotation.data.length
    : 0;
  const totalApplications = sum(efficiency.data.map((row) => row.numeroAplicaciones));
  const activeClients = kpis.data[0]?.clientesActivos ?? 0;
  const activityRate = kpis.data[0]?.tasaActividad ?? 0;

  const apply = () => {
    if (!validationError) setApplied(draft);
  };
  const reset = () => {
    setDraft(EMPTY_ANALYTICS_FILTERS);
    setApplied(EMPTY_ANALYTICS_FILTERS);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-xs font-semibold text-emerald-400">
            <LayoutDashboard className="w-3.5 h-3.5" />
            {badge}
          </div>
          <h1 className="mt-3 text-2xl sm:text-3xl font-bold text-white">{title}</h1>
          <p className="mt-1 text-sm text-slate-400">{subtitle}</p>
        </div>
      </header>

      <FiltersPanel
        value={draft}
        onChange={setDraft}
        onApply={apply}
        onReset={reset}
        validationError={validationError}
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {showClients && (
          <MetricCard
            label="Clientes activos"
            value={kpis.loading || kpis.error ? '—' : formatNumber(activeClients)}
            hint={kpis.error ? 'No disponible' : `Actividad ${formatPercent(activityRate)}`}
            icon={Users}
            tone="emerald"
          />
        )}
        {showProducts && (
          <MetricCard
            label="Productos"
            value={categories.loading || categories.error ? '—' : formatNumber(totalProducts)}
            hint={categories.error ? 'No disponible' : `Valor ${formatCurrency(inventoryValue)}`}
            icon={Boxes}
            tone="blue"
          />
        )}
        {showProducts && (
          <MetricCard
            label="Alertas de stock"
            value={categories.loading || categories.error ? '—' : formatNumber(stockAlerts)}
            hint={alerts.error ? 'Alertas no disponibles' : `${alerts.data.length} registros críticos`}
            icon={TriangleAlert}
            tone="rose"
          />
        )}
        {showClients && (
          <MetricCard
            label="Pedidos"
            value={orders.loading || orders.error ? '—' : formatNumber(orders.total)}
            hint={orders.error ? 'No disponible' : formatCurrency(ordersTotal)}
            icon={ShoppingCart}
            tone="amber"
          />
        )}
        {showProducts && (
          <MetricCard
            label="Rotación promedio"
            value={rotation.loading || rotation.error ? '—' : formatNumber(averageRotation)}
            hint={rotation.error ? 'No disponible' : 'Salidas / stock actual'}
            icon={PackageCheck}
            tone="emerald"
          />
        )}
        {showProducts && (
          <MetricCard
            label="Movimientos"
            value={movements.loading || movements.error ? '—' : formatNumber(movements.total)}
            hint={movements.error ? 'No disponible' : 'Período seleccionado'}
            icon={Boxes}
            tone="blue"
          />
        )}
        {section === 'general' && (
          <MetricCard
            label="Aplicaciones"
            value={efficiency.loading || efficiency.error ? '—' : formatNumber(totalApplications)}
            hint={efficiency.error ? 'No disponible' : `${efficiency.data.length} categorías`}
            icon={FlaskConical}
            tone="amber"
          />
        )}
        {showClients && (
          <MetricCard
            label="Países"
            value={kpis.loading || kpis.error ? '—' : formatNumber(kpis.data[0]?.totalPaises ?? 0)}
            hint={countries.error ? 'No disponible' : `${countries.data.length} con clientes`}
            icon={Users}
            tone="rose"
          />
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {showClients && (
          <AnalyticsPanel
            title="Clientes por país"
            subtitle="Distribución geográfica de la cartera"
            loading={countries.loading}
            error={countries.error}
            isEmpty={countries.data.length === 0}
            onRetry={countries.refetch}
          >
            <div className="space-y-5">
              <BarChart
                data={countries.data.map((row) => ({
                  label: row.pais,
                  value: row.totalClientes,
                }))}
              />
              <DataTable columns={countryColumns} rows={countries.data} />
            </div>
          </AnalyticsPanel>
        )}

        {section === 'clients' && (
          <AnalyticsPanel
            title="Top clientes potenciales"
            subtitle="Ranking por índice de potencial comercial"
            loading={topClients.loading}
            error={topClients.error}
            isEmpty={topClients.data.length === 0}
            onRetry={topClients.refetch}
          >
            <DataTable columns={topClientColumns} rows={topClients.data} />
          </AnalyticsPanel>
        )}

        {showProducts && (
          <AnalyticsPanel
            title="Inventario por categoría"
            subtitle="Productos, stock y valorización"
            loading={categories.loading}
            error={categories.error}
            isEmpty={categories.data.length === 0}
            onRetry={categories.refetch}
          >
            <div className="space-y-5">
              <BarChart
                data={categories.data.map((row) => ({
                  label: row.categoria,
                  value: row.valorTotalInventario,
                  display: formatCurrency(row.valorTotalInventario),
                }))}
              />
              <DataTable columns={categoryColumns} rows={categories.data} />
            </div>
          </AnalyticsPanel>
        )}

        {showProducts && (
          <AnalyticsPanel
            title="Productos de mayor valor"
            subtitle="Ranking por valor de stock"
            loading={topStock.loading}
            error={topStock.error}
            isEmpty={topStock.data.length === 0}
            onRetry={topStock.refetch}
          >
            <DataTable columns={topStockColumns} rows={topStock.data} />
          </AnalyticsPanel>
        )}

        {showProducts && (
          <AnalyticsPanel
            title="Alertas de reabastecimiento"
            subtitle="Productos bajo stock mínimo"
            loading={alerts.loading}
            error={alerts.error}
            isEmpty={alerts.data.length === 0}
            onRetry={alerts.refetch}
          >
            <DataTable columns={alertColumns} rows={alerts.data} />
          </AnalyticsPanel>
        )}

        {section === 'products' && (
          <AnalyticsPanel
            title="Productos por origen"
            subtitle="Distribución de stock según procedencia"
            loading={origins.loading}
            error={origins.error}
            isEmpty={origins.data.length === 0}
            onRetry={origins.refetch}
          >
            <DataTable columns={originColumns} rows={origins.data} />
          </AnalyticsPanel>
        )}

        {showProducts && (
          <AnalyticsPanel
            title="Rotación de inventario"
            subtitle="Período seleccionado"
            loading={rotation.loading}
            error={rotation.error}
            isEmpty={rotation.data.length === 0}
            onRetry={rotation.refetch}
          >
            <div className="space-y-5">
              <BarChart
                data={rotation.data.map((row) => ({
                  label: row.nombre || row.codigo || row.id || 'Producto',
                  value: row.rotacion ?? 0,
                  display: formatNumber(row.rotacion),
                }))}
              />
              <DataTable columns={rotationColumns} rows={rotation.data} />
            </div>
          </AnalyticsPanel>
        )}

        {showProducts && (
          <AnalyticsPanel
            title="Movimientos de stock valorados"
            subtitle="Entradas, salidas y balance económico"
            loading={movements.loading}
            error={movements.error}
            isEmpty={movements.data.length === 0}
            onRetry={movements.refetch}
          >
            <DataTable columns={movementColumns} rows={movements.data} />
          </AnalyticsPanel>
        )}

        {showClients && (
          <AnalyticsPanel
            title="Pedidos por cliente"
            subtitle="Consolidado transaccional SQL Server + MongoDB"
            loading={orders.loading}
            error={orders.error}
            isEmpty={orders.data.length === 0}
            onRetry={orders.refetch}
          >
            <div className="space-y-5">
              <BarChart
                data={orders.data.map((row) => ({
                  label: row.cliente || row.customerId,
                  value: row.montoTotal,
                  display: formatCurrency(row.montoTotal),
                }))}
              />
              <DataTable columns={orderColumns} rows={orders.data} />
            </div>
          </AnalyticsPanel>
        )}

        {section === 'general' && (
          <AnalyticsPanel
            title="Eficiencia de aplicaciones"
            subtitle="Costo y cobertura por categoría"
            loading={efficiency.loading}
            error={efficiency.error}
            isEmpty={efficiency.data.length === 0}
            onRetry={efficiency.refetch}
          >
            <div className="space-y-5">
              <BarChart
                data={efficiency.data.map((row) => ({
                  label: row.category,
                  value: row.costoTotal,
                  display: formatCurrency(row.costoTotal),
                }))}
              />
              <DataTable columns={efficiencyColumns} rows={efficiency.data} />
            </div>
          </AnalyticsPanel>
        )}
      </div>
    </div>
  );
};

export default GeneralDashboardPage;
