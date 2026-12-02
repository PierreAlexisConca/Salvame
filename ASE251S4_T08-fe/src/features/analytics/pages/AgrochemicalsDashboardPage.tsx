import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  BarChart3,
  CalendarClock,
  Droplets,
  FlaskConical,
  LayoutDashboard,
  Sprout,
} from 'lucide-react';
import { analyticsApi } from '../api/analyticsApi';
import { useAnalytics } from '../hooks/useAnalytics';
import { useAnalyticsFilters } from '../hooks/useAnalyticsFilters';
import { useAgrochemicalsDashboardMetrics } from '../hooks/useAgrochemicalsDashboardMetrics';
import { AnalyticsFilters as FiltersPanel } from '../components/AnalyticsFilters';
import { AnalyticsPanel } from '../components/AnalyticsPanel';
import { BarChart } from '../components/BarChart';
import { DataTable, type Column } from '../components/DataTable';
import { MetricCard } from '../components/MetricCard';
import {
  type ActiveIngredient,
  type AgrochemicalCategory,
  type ApplicationEfficiency,
  type CaretakerByCategory,
  type DosageByType,
  type FieldApplication,
  type FieldHistory,
  type ManufacturerRanking,
  type MostUsedAgrochemical,
  type SenasaExpiry,
} from '../types';
import { formatCurrency, formatDate, formatNumber } from '../utils/format';
import { buildParams } from '../utils/params';

const manufacturerColumns: Column<ManufacturerRanking>[] = [
  { key: 'fabricante', label: 'Fabricante', render: (row) => row.fabricante },
  {
    key: 'productos',
    label: 'Productos',
    align: 'right',
    render: (row) => formatNumber(row.totalProductos),
  },
  {
    key: 'categorias',
    label: 'Categorías',
    render: (row) => row.categoriasManejadas?.join(', ') || '—',
  },
  {
    key: 'carencia',
    label: 'Carencia',
    align: 'right',
    render: (row) => `${formatNumber(row.carenciaPromedioDias)} d`,
  },
];

const categoryColumns: Column<AgrochemicalCategory>[] = [
  { key: 'categoria', label: 'Categoría', render: (row) => row.categoria },
  {
    key: 'productos',
    label: 'Productos',
    align: 'right',
    render: (row) => formatNumber(row.totalProductos),
  },
  {
    key: 'dosis',
    label: 'Dosis',
    align: 'right',
    render: (row) => formatNumber(row.dosisPromedioHa),
  },
  {
    key: 'carencia',
    label: 'Carencia',
    align: 'right',
    render: (row) => `${formatNumber(row.carenciaPromedioDias)} d`,
  },
];

const expiryColumns: Column<SenasaExpiry>[] = [
  { key: 'producto', label: 'Producto', render: (row) => row.nombreComercial || '—' },
  { key: 'registro', label: 'Registro', render: (row) => row.registroSenasa || '—' },
  {
    key: 'vencimiento',
    label: 'Vencimiento',
    render: (row) => formatDate(row.fechaVencimiento),
  },
  {
    key: 'dias',
    label: 'Días',
    align: 'right',
    render: (row) => formatNumber(row.diasParaVencer),
  },
  {
    key: 'alerta',
    label: 'Alerta',
    render: (row) => row.estadoAlerta || '—',
  },
];

const ingredientColumns: Column<ActiveIngredient>[] = [
  {
    key: 'ingrediente',
    label: 'Ingrediente activo',
    render: (row) => row.ingredienteActivo,
  },
  {
    key: 'formulaciones',
    label: 'Formulaciones',
    align: 'right',
    render: (row) => formatNumber(row.totalFormulaciones),
  },
  {
    key: 'fabricantes',
    label: 'Fabricantes',
    align: 'right',
    render: (row) => formatNumber(row.totalFabricantes),
  },
  {
    key: 'carencia',
    label: 'Carencia',
    align: 'right',
    render: (row) => `${formatNumber(row.carenciaPromedioDias)} d`,
  },
];

const withholdingPeriodColumns: Column<CaretakerByCategory>[] = [
  { key: 'categoria', label: 'Categoría', render: (row) => row.categoria },
  {
    key: 'range',
    label: 'Rango',
    render: (row) => row.rangoCarencia || `${row.carenciaMinima} - ${row.carenciaMaxima} días`,
  },
  {
    key: 'promedio',
    label: 'Promedio',
    align: 'right',
    render: (row) => `${formatNumber(row.carenciaPromedio)} d`,
  },
  {
    key: 'productos',
    label: 'Productos',
    align: 'right',
    render: (row) => formatNumber(row.totalProductos),
  },
];

const dosageColumns: Column<DosageByType>[] = [
  { key: 'categoria', label: 'Categoría', render: (row) => row.categoria },
  {
    key: 'dosis',
    label: 'Dosis promedio',
    align: 'right',
    render: (row) => `${formatNumber(row.dosisPromedio)} ${row.unidadMedida}`,
  },
  {
    key: 'range',
    label: 'Rango',
    align: 'right',
    render: (row) => `${formatNumber(row.dosisMinima)} - ${formatNumber(row.dosisMaxima)}`,
  },
  {
    key: 'productos',
    label: 'Productos',
    align: 'right',
    render: (row) => formatNumber(row.totalProductos),
  },
];

const applicationColumns: Column<FieldApplication>[] = [
  { key: 'numero', label: 'N°', render: (row) => row.applicationNumber },
  { key: 'campo', label: 'Campo', render: (row) => row.fieldName },
  {
    key: 'fecha',
    label: 'Fecha',
    render: (row) => formatDate(row.applicationDate),
  },
  {
    key: 'area',
    label: 'Ha',
    align: 'right',
    render: (row) => formatNumber(row.areaHectares),
  },
  { key: 'estado', label: 'Estado', render: (row) => row.status },
  {
    key: 'costo',
    label: 'Costo',
    align: 'right',
    render: (row) => formatCurrency(row.totalCost),
  },
];

const mostUsedColumns: Column<MostUsedAgrochemical>[] = [
  { key: 'producto', label: 'Agroquímico', render: (row) => row.agrochemicalName },
  { key: 'categoria', label: 'Categoría', render: (row) => row.category },
  {
    key: 'frecuencia',
    label: 'Usos',
    align: 'right',
    render: (row) => formatNumber(row.frecuenciaUso),
  },
  {
    key: 'hectareas',
    label: 'Ha',
    align: 'right',
    render: (row) => formatNumber(row.hectareasTotales),
  },
  {
    key: 'costo',
    label: 'Costo',
    align: 'right',
    render: (row) => formatCurrency(row.costoTotal),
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
    key: 'costoHa',
    label: 'Costo/Ha',
    align: 'right',
    render: (row) => formatCurrency(row.costoPromedioHa),
  },
  {
    key: 'hectareas',
    label: 'Ha',
    align: 'right',
    render: (row) => formatNumber(row.hectareasTotales),
  },
  {
    key: 'total',
    label: 'Total',
    align: 'right',
    render: (row) => formatCurrency(row.costoTotal),
  },
];

const historyColumns: Column<FieldHistory>[] = [
  { key: 'campo', label: 'Campo', render: (row) => row.fieldName },
  {
    key: 'aplicaciones',
    label: 'Aplicaciones',
    align: 'right',
    render: (row) => formatNumber(row.totalAplicaciones),
  },
  {
    key: 'hectareas',
    label: 'Ha',
    align: 'right',
    render: (row) => formatNumber(row.hectareasTratadas),
  },
  {
    key: 'costo',
    label: 'Costo',
    align: 'right',
    render: (row) => formatCurrency(row.costoTotal),
  },
  {
    key: 'ultima',
    label: 'Última',
    render: (row) => formatDate(row.ultimaAplicacion),
  },
];

export const AgrochemicalsDashboardPage = () => {
  const { draft, setDraft, applied, validationError, apply, reset } = useAnalyticsFilters();

  const categoryParams = useMemo(() => buildParams(applied, { category: true }), [applied]);
  const applicationParams = useMemo(
    () => buildParams(applied, { period: true, category: true, status: true, field: true }),
    [applied],
  );
  const expiryParams = useMemo(
    () => ({ ...categoryParams, diasVencimiento: 180 }),
    [categoryParams],
  );

  const manufacturers = useAnalytics(analyticsApi.getManufacturers, categoryParams);
  const categories = useAnalytics(analyticsApi.getAgrochemicalCategories, categoryParams);
  const expiry = useAnalytics(analyticsApi.getSenasaExpiry, expiryParams);
  const ingredients = useAnalytics(analyticsApi.getActiveIngredients, categoryParams);
  const withholdingPeriods = useAnalytics(analyticsApi.getCaretakerByCategory, categoryParams);
  const dosage = useAnalytics(analyticsApi.getDosageByType, categoryParams);
  const applications = useAnalytics(analyticsApi.getApplications, applicationParams);
  const mostUsed = useAnalytics(analyticsApi.getMostUsed, {
    ...applicationParams,
    limit: 20,
  });
  const efficiency = useAnalytics(analyticsApi.getEfficiency, applicationParams);
  const history = useAnalytics(analyticsApi.getFieldHistory, applicationParams);

  const { totalProducts, totalApplicationsCost, uniqueFields, averageDosage } =
    useAgrochemicalsDashboardMetrics({
      categoriesData: categories.data,
      applicationsData: applications.data,
      historyData: history.data,
      dosageData: dosage.data,
    });

  return (
    <div className="space-y-6 animate-fade-in">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-xs font-semibold text-emerald-400">
            <BarChart3 className="w-3.5 h-3.5" />
            Backend Analítico · ASE251S4_T08_ba
          </div>
          <h1 className="mt-3 text-2xl sm:text-3xl font-bold text-white">
            Dashboard de Agroquímicos
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Diez indicadores calculados con MongoDB y SQL Server. Todos los valores provienen de
            respuestas HTTP reales del servicio analítico.
          </p>
        </div>
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-700 text-sm text-slate-300 hover:border-emerald-500/40 hover:text-emerald-400 transition-colors"
        >
          <LayoutDashboard className="w-4 h-4" />
          Dashboard General
        </Link>
      </header>

      <FiltersPanel
        value={draft}
        onChange={setDraft}
        onApply={apply}
        onReset={reset}
        validationError={validationError}
        showCategory
        showStatus
        showField
      />

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <MetricCard
          label="Fabricantes"
          value={manufacturers.loading || manufacturers.error ? '—' : formatNumber(manufacturers.data.length)}
          hint={manufacturers.error ? 'No disponible' : 'Registros analizados'}
          icon={FlaskConical}
          tone="emerald"
        />
        <MetricCard
          label="Agroquímicos"
          value={categories.loading || categories.error ? '—' : formatNumber(totalProducts)}
          hint={categories.error ? 'No disponible' : 'Suma por categoría'}
          icon={Sprout}
          tone="blue"
        />
        <MetricCard
          label="Alertas SENASA"
          value={expiry.loading || expiry.error ? '—' : formatNumber(expiry.data.length)}
          hint={expiry.error ? 'No disponible' : 'Próximos a vencer'}
          icon={AlertTriangle}
          tone="rose"
        />
        <MetricCard
          label="Ingredientes"
          value={ingredients.loading || ingredients.error ? '—' : formatNumber(ingredients.data.length)}
          hint={ingredients.error ? 'No disponible' : 'Activos únicos'}
          icon={Droplets}
          tone="amber"
        />
        <MetricCard
          label="Aplicaciones"
          value={applications.loading || applications.error ? '—' : formatNumber(applications.total)}
          hint={applications.error ? 'No disponible' : formatCurrency(totalApplicationsCost)}
          icon={CalendarClock}
          tone="blue"
        />
        <MetricCard
          label="Campos"
          value={history.loading || history.error ? '—' : formatNumber(uniqueFields)}
          hint={history.error ? 'No disponible' : `Dosis prom. ${formatNumber(averageDosage)}`}
          icon={BarChart3}
          tone="emerald"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <AnalyticsPanel
          title="Ranking de fabricantes"
          subtitle="Productos registrados por laboratorio"
          loading={manufacturers.loading}
          error={manufacturers.error}
          isEmpty={manufacturers.data.length === 0}
          onRetry={manufacturers.refetch}
        >
          <div className="space-y-5">
            <BarChart
              data={manufacturers.data.map((row) => ({
                label: row.fabricante,
                value: row.totalProductos,
              }))}
            />
            <DataTable columns={manufacturerColumns} rows={manufacturers.data} />
          </div>
        </AnalyticsPanel>

        <AnalyticsPanel
          title="Distribución por categoría"
          subtitle="Categorías fitosanitarias del catálogo"
          loading={categories.loading}
          error={categories.error}
          isEmpty={categories.data.length === 0}
          onRetry={categories.refetch}
        >
          <div className="space-y-5">
            <BarChart
              data={categories.data.map((row) => ({
                label: row.categoria,
                value: row.totalProductos,
              }))}
            />
            <DataTable columns={categoryColumns} rows={categories.data} />
          </div>
        </AnalyticsPanel>

        <AnalyticsPanel
          title="Vencimiento SENASA"
          subtitle="Registros próximos a vencer (ventana de 180 días)"
          loading={expiry.loading}
          error={expiry.error}
          isEmpty={expiry.data.length === 0}
          onRetry={expiry.refetch}
        >
          <DataTable columns={expiryColumns} rows={expiry.data} />
        </AnalyticsPanel>

        <AnalyticsPanel
          title="Ingredientes activos"
          subtitle="Formulaciones agrupadas por compuesto"
          loading={ingredients.loading}
          error={ingredients.error}
          isEmpty={ingredients.data.length === 0}
          onRetry={ingredients.refetch}
        >
          <div className="space-y-5">
            <BarChart
              data={ingredients.data.map((row) => ({
                label: row.ingredienteActivo,
                value: row.totalFormulaciones,
              }))}
            />
            <DataTable columns={ingredientColumns} rows={ingredients.data} />
          </div>
        </AnalyticsPanel>

        <AnalyticsPanel
          title="Carencia por categoría"
          subtitle="Días de espera antes de cosecha"
          loading={withholdingPeriods.loading}
          error={withholdingPeriods.error}
          isEmpty={withholdingPeriods.data.length === 0}
          onRetry={withholdingPeriods.refetch}
        >
          <div className="space-y-5">
            <BarChart
              data={withholdingPeriods.data.map((row) => ({
                label: row.categoria,
                value: row.carenciaPromedio,
                display: `${formatNumber(row.carenciaPromedio)} d`,
              }))}
            />
            <DataTable columns={withholdingPeriodColumns} rows={withholdingPeriods.data} />
          </div>
        </AnalyticsPanel>

        <AnalyticsPanel
          title="Dosificación por tipo"
          subtitle="Dosis promedio por categoría fitosanitaria"
          loading={dosage.loading}
          error={dosage.error}
          isEmpty={dosage.data.length === 0}
          onRetry={dosage.refetch}
        >
          <div className="space-y-5">
            <BarChart
              data={dosage.data.map((row) => ({
                label: row.categoria,
                value: row.dosisPromedio,
                display: formatNumber(row.dosisPromedio),
              }))}
            />
            <DataTable columns={dosageColumns} rows={dosage.data} />
          </div>
        </AnalyticsPanel>

        <AnalyticsPanel
          title="Aplicaciones por período"
          subtitle="Aplicaciones de campo filtrables por fecha, estado y categoría"
          loading={applications.loading}
          error={applications.error}
          isEmpty={applications.data.length === 0}
          onRetry={applications.refetch}
        >
          <DataTable columns={applicationColumns} rows={applications.data} />
        </AnalyticsPanel>

        <AnalyticsPanel
          title="Agroquímicos más utilizados"
          subtitle="Frecuencia de uso en campo"
          loading={mostUsed.loading}
          error={mostUsed.error}
          isEmpty={mostUsed.data.length === 0}
          onRetry={mostUsed.refetch}
        >
          <div className="space-y-5">
            <BarChart
              data={mostUsed.data.map((row) => ({
                label: row.agrochemicalName,
                value: row.frecuenciaUso,
              }))}
            />
            <DataTable columns={mostUsedColumns} rows={mostUsed.data} />
          </div>
        </AnalyticsPanel>

        <AnalyticsPanel
          title="Eficiencia de aplicaciones"
          subtitle="Costo y dosis por categoría"
          loading={efficiency.loading}
          error={efficiency.error}
          isEmpty={efficiency.data.length === 0}
          onRetry={efficiency.refetch}
        >
          <div className="space-y-5">
            <BarChart
              data={efficiency.data.map((row) => ({
                label: row.category,
                value: row.costoPromedioHa,
                display: formatCurrency(row.costoPromedioHa),
              }))}
            />
            <DataTable columns={efficiencyColumns} rows={efficiency.data} />
          </div>
        </AnalyticsPanel>

        <AnalyticsPanel
          title="Historial por campo"
          subtitle="Trazabilidad de aplicaciones por parcela"
          loading={history.loading}
          error={history.error}
          isEmpty={history.data.length === 0}
          onRetry={history.refetch}
        >
          <DataTable columns={historyColumns} rows={history.data} />
        </AnalyticsPanel>
      </div>
    </div>
  );
};

export default AgrochemicalsDashboardPage;
