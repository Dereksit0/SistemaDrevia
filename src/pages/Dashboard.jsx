import { useCallback, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowDownRight,
  ArrowUpRight,
  Banknote,
  CheckSquare,
  FolderKanban,
  HandCoins,
  TrendingUp,
  Wallet,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useDashboardStats } from '@/hooks/useDashboardStats'
import { useRealtime } from '@/hooks/useRealtime'
import { formatCurrency, formatDate } from '@/utils/format'
import { ESTADO_PAGO, ESTADO_TAREA, TIPO_PAGO } from '@/utils/labels'
import Badge from '@/components/ui/Badge'
import ErrorState from '@/components/ui/ErrorState'
import { CardSkeleton } from '@/components/ui/Skeleton'

const COLORES_BARRAS = ['#94a3b8', '#3b82f6', '#10b981', '#f59e0b']

function StatCard({ icon: Icon, label, value, sub, accent = 'text-primary-800', iconBg = 'bg-slate-100' }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm transition-all duration-200 hover:shadow-md">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500">{label}</p>
        <div className={`rounded-lg p-2 ${iconBg}`}>
          <Icon className="h-4 w-4 text-slate-600" />
        </div>
      </div>
      <p className={`mt-2 text-2xl font-bold ${accent}`}>{value}</p>
      {sub && <div className="mt-1 text-xs text-slate-500">{sub}</div>}
    </div>
  )
}

// Fila de pago urgente: ROJO si vencido, AMARILLO si vence en <3 días
function filaUrgencia(dias) {
  if (dias < 0) return 'bg-red-50 hover:bg-red-100/70'
  if (dias < 3) return 'bg-amber-50 hover:bg-amber-100/70'
  return 'hover:bg-slate-50'
}

export default function Dashboard() {
  const navigate = useNavigate()
  const { stats, loading, error, refetch } = useDashboardStats()

  // Realtime: el dashboard se actualiza solo, sin refresh
  const refetchSilencioso = useCallback(() => refetch({ silencioso: true }), [refetch])
  useRealtime(['proyectos', 'tareas', 'pagos', 'historial_pagos', 'gastos'], refetchSilencioso)

  const datosDonut = useMemo(
    () => [
      { name: 'Cobrado', value: stats.totalCobrado },
      { name: 'Pendiente', value: stats.totalPendiente },
    ],
    [stats.totalCobrado, stats.totalPendiente]
  )

  if (error) return <ErrorState message={error} onRetry={refetch} />

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>
        <CardSkeleton className="h-64" />
        <div className="grid gap-4 lg:grid-cols-2">
          <CardSkeleton className="h-72" />
          <CardSkeleton className="h-72" />
        </div>
      </div>
    )
  }

  const hayDonut = stats.totalCobrado > 0 || stats.totalPendiente > 0

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-primary-800">Dashboard</h1>
        <p className="text-sm text-slate-500">Resumen general de DREVIA · se actualiza en tiempo real</p>
      </div>

      {/* Fila 1: Stat cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={FolderKanban}
          label="Proyectos activos"
          value={stats.proyectos.total}
          sub={`${stats.proyectos.enProgreso} en progreso · ${stats.proyectos.pendientes} pendientes`}
        />
        <StatCard
          icon={Banknote}
          label="Cobrado este mes"
          value={formatCurrency(stats.cobradoMes)}
          accent="text-success"
          iconBg="bg-emerald-50"
          sub={
            stats.variacion !== null ? (
              <span
                className={`inline-flex items-center gap-0.5 font-medium ${
                  stats.variacion >= 0 ? 'text-success' : 'text-danger'
                }`}
              >
                {stats.variacion >= 0 ? (
                  <ArrowUpRight className="h-3 w-3" />
                ) : (
                  <ArrowDownRight className="h-3 w-3" />
                )}
                {Math.abs(stats.variacion)}% vs mes anterior
              </span>
            ) : (
              'Sin datos del mes anterior'
            )
          }
        />
        <StatCard
          icon={Wallet}
          label="Pendiente de cobrar"
          value={formatCurrency(stats.totalPendiente)}
          accent={stats.totalPendiente > 0 ? 'text-warning' : 'text-primary-800'}
          iconBg="bg-amber-50"
          sub="Total de todos los proyectos"
        />
        <StatCard
          icon={TrendingUp}
          label="Ganancia neta del mes"
          value={formatCurrency(stats.gananciaNeta)}
          accent={stats.gananciaNeta >= 0 ? 'text-success' : 'text-danger'}
          iconBg={stats.gananciaNeta >= 0 ? 'bg-emerald-50' : 'bg-red-50'}
          sub={`Cobrado − gastos (${formatCurrency(stats.gastosMes)} en gastos)`}
        />
      </div>

      {/* Fila 2: Pagos urgentes */}
      <section className="rounded-lg border border-slate-200 bg-white shadow-sm">
        <h2 className="border-b border-slate-200 px-6 py-4 text-base font-semibold text-primary-800">
          Pagos urgentes
        </h2>
        {stats.pagosUrgentes.length === 0 ? (
          <p className="px-6 py-8 text-center text-sm text-slate-500">
            🎉 No hay pagos urgentes pendientes.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <th className="px-4 py-3">Cliente</th>
                  <th className="hidden px-4 py-3 sm:table-cell">Proyecto</th>
                  <th className="px-4 py-3 text-right">Monto</th>
                  <th className="px-4 py-3">Vencimiento</th>
                  <th className="px-4 py-3">Estado</th>
                </tr>
              </thead>
              <tbody>
                {stats.pagosUrgentes.map((p) => {
                  const estado = ESTADO_PAGO[p.estado] ?? ESTADO_PAGO.pendiente
                  return (
                    <tr
                      key={p.id}
                      onClick={() => navigate(`/proyectos/${p.proyecto_id}`)}
                      className={`cursor-pointer border-b border-slate-100 transition-all duration-200 last:border-0 ${filaUrgencia(p.dias)}`}
                    >
                      <td className="px-4 py-3 text-sm font-medium text-slate-800">
                        {p.cliente?.nombre ?? '—'}
                      </td>
                      <td className="hidden px-4 py-3 text-sm text-slate-600 sm:table-cell">
                        {p.proyecto?.nombre ?? '—'}
                      </td>
                      <td className="px-4 py-3 text-right text-sm font-semibold text-slate-800">
                        {formatCurrency(p.monto_pendiente)}
                      </td>
                      <td
                        className={`px-4 py-3 text-sm ${
                          p.dias < 0 ? 'font-semibold text-danger' : p.dias < 3 ? 'font-medium text-amber-600' : 'text-slate-600'
                        }`}
                      >
                        {formatDate(p.proxima_fecha_cobro)}
                        {p.dias < 0 && <span className="block text-xs">Vencido hace {Math.abs(p.dias)} días</span>}
                        {p.dias === 0 && <span className="block text-xs">Vence hoy</span>}
                        {p.dias > 0 && p.dias < 3 && <span className="block text-xs">En {p.dias} día{p.dias === 1 ? '' : 's'}</span>}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={estado.variant}>{estado.label}</Badge>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Fila 3: Gráficos */}
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-base font-semibold text-primary-800">Cobrado vs Pendiente</h2>
          {hayDonut ? (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie
                  data={datosDonut}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={70}
                  outerRadius={100}
                  paddingAngle={3}
                >
                  <Cell fill="#10b981" />
                  <Cell fill="#f59e0b" />
                </Pie>
                <Tooltip formatter={(v) => formatCurrency(v)} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <p className="py-16 text-center text-sm text-slate-500">
              Sin datos de pagos todavía.
            </p>
          )}
        </section>

        <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-base font-semibold text-primary-800">Proyectos por estado</h2>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={stats.proyectos.porEstado}>
              <XAxis dataKey="estado" tick={{ fontSize: 12 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="cantidad" name="Proyectos" radius={[6, 6, 0, 0]}>
                {stats.proyectos.porEstado.map((entry, i) => (
                  <Cell key={entry.estado} fill={COLORES_BARRAS[i]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </section>
      </div>

      {/* Fila 4: Actividad reciente */}
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-lg border border-slate-200 bg-white shadow-sm">
          <h2 className="flex items-center gap-2 border-b border-slate-200 px-6 py-4 text-base font-semibold text-primary-800">
            <CheckSquare className="h-4 w-4" />
            Últimas tareas modificadas
          </h2>
          {stats.ultimasTareas.length === 0 ? (
            <p className="px-6 py-8 text-center text-sm text-slate-500">Sin actividad de tareas.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {stats.ultimasTareas.map((t) => {
                const estado = ESTADO_TAREA[t.estado] ?? ESTADO_TAREA.pendiente
                return (
                  <li
                    key={t.id}
                    onClick={() => navigate(`/proyectos/${t.proyecto_id}`)}
                    className="flex cursor-pointer items-center gap-3 px-6 py-3 transition-all duration-200 hover:bg-slate-50"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-slate-800">{t.titulo}</p>
                      <p className="truncate text-xs text-slate-500">{t.proyecto?.nombre}</p>
                    </div>
                    <Badge variant={estado.variant}>{estado.label}</Badge>
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        <section className="rounded-lg border border-slate-200 bg-white shadow-sm">
          <h2 className="flex items-center gap-2 border-b border-slate-200 px-6 py-4 text-base font-semibold text-primary-800">
            <HandCoins className="h-4 w-4" />
            Últimos pagos registrados
          </h2>
          {stats.ultimosPagos.length === 0 ? (
            <p className="px-6 py-8 text-center text-sm text-slate-500">Sin pagos registrados.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {stats.ultimosPagos.map((h) => (
                <li
                  key={h.id}
                  onClick={() => navigate(`/proyectos/${h.proyecto_id}`)}
                  className="flex cursor-pointer items-center gap-3 px-6 py-3 transition-all duration-200 hover:bg-slate-50"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-800">
                      {h.proyecto?.nombre ?? '—'}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      {h.cliente?.nombre} · {TIPO_PAGO[h.tipo] ?? h.tipo} · {formatDate(h.fecha_pago)}
                    </p>
                  </div>
                  <span className="text-sm font-semibold text-success">
                    +{formatCurrency(h.monto)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}
