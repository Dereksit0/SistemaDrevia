import { memo, useCallback, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Banknote, HandCoins } from 'lucide-react'
import { usePagos } from '@/hooks/usePagos'
import { formatCurrency, formatDate } from '@/utils/format'
import { ESTADO_PAGO } from '@/utils/labels'
import Badge from '@/components/ui/Badge'
import EmptyState from '@/components/ui/EmptyState'
import ErrorState from '@/components/ui/ErrorState'
import { TableSkeleton, CardSkeleton } from '@/components/ui/Skeleton'
import RegistrarPagoModal from '@/components/pagos/RegistrarPagoModal'

const FILTROS = [
  { id: 'pendientes', label: 'Solo pendientes' },
  { id: 'pagados', label: 'Solo pagados' },
  { id: 'todos', label: 'Todos' },
]

// Color de fila según urgencia: vencido → rojo, <3 días → amarillo
function claseUrgencia(pago) {
  if (pago.estado === 'pagado' || pago.dias === null) return ''
  if (pago.dias < 0) return 'bg-red-50 hover:bg-red-100/70'
  if (pago.dias < 3) return 'bg-amber-50 hover:bg-amber-100/70'
  return ''
}

const PagoRow = memo(function PagoRow({ pago, onOpen, onCobrar }) {
  const estado = ESTADO_PAGO[pago.estado] ?? ESTADO_PAGO.pendiente
  const pct =
    Number(pago.monto_total) > 0
      ? Math.min(100, Math.round((Number(pago.monto_cobrado) / Number(pago.monto_total)) * 100))
      : 0
  const vencido = pago.estado !== 'pagado' && pago.dias !== null && pago.dias < 0

  return (
    <tr
      onClick={() => onOpen(pago.proyecto_id)}
      className={`cursor-pointer border-b border-slate-100 transition-all duration-200 last:border-0 hover:bg-slate-50 ${claseUrgencia(pago)}`}
    >
      <td className="px-4 py-3">
        <p className="text-sm font-medium text-slate-800">{pago.cliente?.nombre ?? '—'}</p>
        <p className="text-xs text-slate-500 sm:hidden">{pago.proyecto?.nombre}</p>
      </td>
      <td className="hidden px-4 py-3 text-sm text-slate-600 sm:table-cell">
        {pago.proyecto?.nombre ?? '—'}
      </td>
      <td className="hidden px-4 py-3 text-right text-sm text-slate-600 md:table-cell">
        {formatCurrency(pago.monto_total)}
      </td>
      <td className="hidden px-4 py-3 text-right text-sm font-medium text-success lg:table-cell">
        {formatCurrency(pago.monto_cobrado)}
      </td>
      <td className="px-4 py-3 text-right text-sm font-semibold text-slate-800">
        {formatCurrency(pago.monto_pendiente)}
      </td>
      <td className="hidden px-4 py-3 md:table-cell">
        <div className="flex items-center gap-2">
          <div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-200">
            <div
              className={`h-full rounded-full transition-all duration-200 ${
                pct >= 100 ? 'bg-success' : 'bg-primary-800'
              }`}
              style={{ width: `${pct}%` }}
            />
          </div>
          <span className="text-xs text-slate-500">{pct}%</span>
        </div>
      </td>
      <td className={`px-4 py-3 text-sm ${vencido ? 'font-semibold text-danger' : 'text-slate-600'}`}>
        {pago.proxima_fecha_cobro ? (
          <>
            {formatDate(pago.proxima_fecha_cobro)}
            {vencido && <span className="block text-xs">({Math.abs(pago.dias)} días vencido)</span>}
            {!vencido && pago.estado !== 'pagado' && pago.dias !== null && pago.dias < 3 && (
              <span className="block text-xs text-amber-600">
                {pago.dias === 0 ? 'Vence hoy' : `Vence en ${pago.dias} día${pago.dias === 1 ? '' : 's'}`}
              </span>
            )}
          </>
        ) : (
          '—'
        )}
      </td>
      <td className="px-4 py-3">
        <Badge variant={estado.variant}>{estado.label}</Badge>
      </td>
      <td className="px-4 py-3 text-right">
        {pago.estado !== 'pagado' && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              onCobrar(pago)
            }}
            className="rounded-lg bg-success/10 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 transition-all duration-200 hover:bg-success hover:text-white"
          >
            Cobrar
          </button>
        )}
      </td>
    </tr>
  )
})

export default function Pagos() {
  const navigate = useNavigate()
  const { pagos, loading, error, refetch, registrar } = usePagos()
  const [filtro, setFiltro] = useState('pendientes')
  const [cobrando, setCobrando] = useState(null)

  const filtrados = useMemo(() => {
    if (filtro === 'pendientes') return pagos.filter((p) => p.estado !== 'pagado')
    if (filtro === 'pagados') return pagos.filter((p) => p.estado === 'pagado')
    return pagos
  }, [pagos, filtro])

  const totales = useMemo(() => {
    let cobrado = 0
    let pendiente = 0
    let vencidos = 0
    for (const p of pagos) {
      cobrado += Number(p.monto_cobrado) || 0
      pendiente += Number(p.monto_pendiente) || 0
      if (p.estado !== 'pagado' && p.dias !== null && p.dias < 0) vencidos++
    }
    return { cobrado, pendiente, vencidos }
  }, [pagos])

  const abrirProyecto = useCallback(
    (proyectoId) => navigate(`/proyectos/${proyectoId}`),
    [navigate]
  )
  const abrirCobro = useCallback((pago) => setCobrando(pago), [])

  const handleRegistrar = async (values) => {
    const ok = await registrar(cobrando, values)
    return ok
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-primary-800">Pagos</h1>
        <p className="text-sm text-slate-500">Control de cobros de todos los proyectos</p>
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-3">
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Total cobrado</p>
            <p className="mt-1 text-2xl font-bold text-success">{formatCurrency(totales.cobrado)}</p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Total pendiente</p>
            <p className="mt-1 text-2xl font-bold text-warning">
              {formatCurrency(totales.pendiente)}
            </p>
          </div>
          <div
            className={`rounded-lg border p-5 shadow-sm ${
              totales.vencidos > 0 ? 'border-red-200 bg-red-50' : 'border-slate-200 bg-white'
            }`}
          >
            <p className="text-sm text-slate-500">Pagos vencidos</p>
            <p
              className={`mt-1 text-2xl font-bold ${
                totales.vencidos > 0 ? 'text-danger' : 'text-slate-800'
              }`}
            >
              {totales.vencidos}
            </p>
          </div>
        </div>
      )}

      <div className="flex rounded-lg border border-slate-200 bg-white p-1 shadow-sm sm:w-fit">
        {FILTROS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            onClick={() => setFiltro(id)}
            className={`flex-1 rounded-md px-4 py-1.5 text-sm font-medium transition-all duration-200 sm:flex-none ${
              filtro === id ? 'bg-primary-800 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <TableSkeleton rows={6} cols={7} />
      ) : error ? (
        <ErrorState message={error} onRetry={refetch} />
      ) : pagos.length === 0 ? (
        <EmptyState
          icon={HandCoins}
          title="Sin registros de pago"
          description="Al crear un proyecto se genera automáticamente su registro de pago."
          actionLabel="Ir a proyectos"
          onAction={() => navigate('/proyectos')}
        />
      ) : filtrados.length === 0 ? (
        <EmptyState
          icon={Banknote}
          title={filtro === 'pendientes' ? '¡Todo cobrado!' : 'Sin resultados'}
          description={
            filtro === 'pendientes'
              ? 'No tienes cobros pendientes en este momento.'
              : 'No hay pagos con este filtro.'
          }
        />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white shadow-sm">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                <th className="px-4 py-3">Cliente</th>
                <th className="hidden px-4 py-3 sm:table-cell">Proyecto</th>
                <th className="hidden px-4 py-3 text-right md:table-cell">Total</th>
                <th className="hidden px-4 py-3 text-right lg:table-cell">Cobrado</th>
                <th className="px-4 py-3 text-right">Pendiente</th>
                <th className="hidden px-4 py-3 md:table-cell">% Pagado</th>
                <th className="px-4 py-3">Próximo cobro</th>
                <th className="px-4 py-3">Estado</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {filtrados.map((p) => (
                <PagoRow key={p.id} pago={p} onOpen={abrirProyecto} onCobrar={abrirCobro} />
              ))}
            </tbody>
          </table>
        </div>
      )}

      <RegistrarPagoModal
        open={cobrando !== null}
        onClose={() => setCobrando(null)}
        onSubmit={handleRegistrar}
        pago={cobrando}
        titulo={
          cobrando
            ? `Registrar pago — ${cobrando.proyecto?.nombre ?? ''}`
            : 'Registrar pago'
        }
      />
    </div>
  )
}
