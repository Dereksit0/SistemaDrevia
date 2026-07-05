import { useState } from 'react'
import { Banknote, CalendarClock, Plus, Trash2, Wallet, CircleDollarSign } from 'lucide-react'
import { usePagosProyecto } from '@/hooks/usePagos'
import { formatCurrency, formatDate, daysUntil } from '@/utils/format'
import { TIPO_PAGO } from '@/utils/labels'
import ErrorState from '@/components/ui/ErrorState'
import ConfirmDialog from '@/components/ui/ConfirmDialog'
import { CardSkeleton } from '@/components/ui/Skeleton'
import RegistrarPagoModal from '@/components/pagos/RegistrarPagoModal'

function ResumenCard({ icon: Icon, label, value, accent }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center gap-2 text-sm text-slate-500">
        <Icon className="h-4 w-4" />
        {label}
      </div>
      <p className={`mt-2 text-2xl font-bold ${accent}`}>{value}</p>
    </div>
  )
}

export default function TabPagos({ proyectoId }) {
  const { pago, historial, loading, error, refetch, registrar, eliminarCobro, actualizarFechaCobro } =
    usePagosProyecto(proyectoId)
  const [modalPago, setModalPago] = useState(false)
  const [aEliminar, setAEliminar] = useState(null)

  if (loading) {
    return (
      <div className="grid gap-4 sm:grid-cols-3">
        <CardSkeleton />
        <CardSkeleton />
        <CardSkeleton />
      </div>
    )
  }
  if (error) return <ErrorState message={error} onRetry={refetch} />
  if (!pago) return <ErrorState message="Este proyecto no tiene registro de pago." onRetry={refetch} />

  const vencido = pago.estado !== 'pagado' && pago.proxima_fecha_cobro && daysUntil(pago.proxima_fecha_cobro) < 0

  return (
    <div className="space-y-6">
      {/* Resumen */}
      <div className="grid gap-4 sm:grid-cols-3">
        <ResumenCard
          icon={CircleDollarSign}
          label="Total del proyecto"
          value={formatCurrency(pago.monto_total)}
          accent="text-primary-800"
        />
        <ResumenCard
          icon={Banknote}
          label="Cobrado"
          value={formatCurrency(pago.monto_cobrado)}
          accent="text-success"
        />
        <ResumenCard
          icon={Wallet}
          label="Pendiente"
          value={formatCurrency(pago.monto_pendiente)}
          accent={Number(pago.monto_pendiente) > 0 ? 'text-danger' : 'text-success'}
        />
      </div>

      {/* Próxima fecha de cobro + acción principal */}
      <div className="flex flex-wrap items-end justify-between gap-4 rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
        <div>
          <label
            htmlFor="fecha-cobro"
            className="mb-1 flex items-center gap-1.5 text-sm font-medium text-slate-700"
          >
            <CalendarClock className="h-4 w-4" />
            Próxima fecha de cobro
            {vencido && (
              <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-semibold text-red-700">
                VENCIDO
              </span>
            )}
          </label>
          <input
            id="fecha-cobro"
            type="date"
            defaultValue={pago.proxima_fecha_cobro ?? ''}
            onBlur={(e) => {
              if (e.target.value !== (pago.proxima_fecha_cobro ?? '')) {
                actualizarFechaCobro(e.target.value)
              }
            }}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none transition-all duration-200 focus:border-primary-800 focus:ring-2 focus:ring-primary-800/20"
          />
        </div>
        <button
          type="button"
          onClick={() => setModalPago(true)}
          className="flex items-center gap-2 rounded-lg bg-success px-4 py-2 text-sm font-medium text-white transition-all duration-200 hover:bg-emerald-600"
        >
          <Plus className="h-4 w-4" />
          Registrar pago
        </button>
      </div>

      {/* Historial */}
      <section className="rounded-lg border border-slate-200 bg-white shadow-sm">
        <h3 className="border-b border-slate-200 px-6 py-4 text-sm font-semibold text-primary-800">
          Historial de pagos ({historial.length})
        </h3>
        {historial.length === 0 ? (
          <p className="px-6 py-8 text-center text-sm text-slate-500">
            Aún no se han registrado cobros para este proyecto.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <th className="px-4 py-3">Fecha</th>
                  <th className="px-4 py-3">Tipo</th>
                  <th className="hidden px-4 py-3 sm:table-cell">Método</th>
                  <th className="hidden px-4 py-3 md:table-cell">Notas</th>
                  <th className="px-4 py-3 text-right">Monto</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody>
                {historial.map((h) => (
                  <tr key={h.id} className="border-b border-slate-100 last:border-0">
                    <td className="px-4 py-3 text-sm text-slate-600">{formatDate(h.fecha_pago)}</td>
                    <td className="px-4 py-3 text-sm text-slate-600">{TIPO_PAGO[h.tipo] ?? h.tipo}</td>
                    <td className="hidden px-4 py-3 text-sm text-slate-600 sm:table-cell">
                      {h.metodo || '—'}
                    </td>
                    <td className="hidden max-w-52 truncate px-4 py-3 text-sm text-slate-500 md:table-cell">
                      {h.notas || '—'}
                    </td>
                    <td className="px-4 py-3 text-right text-sm font-semibold text-success">
                      {formatCurrency(h.monto)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setAEliminar(h)}
                        className="rounded-lg p-1.5 text-slate-400 transition-all duration-200 hover:bg-red-50 hover:text-danger"
                        aria-label="Eliminar cobro"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <RegistrarPagoModal
        open={modalPago}
        onClose={() => setModalPago(false)}
        onSubmit={registrar}
        pago={pago}
      />

      <ConfirmDialog
        open={aEliminar !== null}
        onClose={() => setAEliminar(null)}
        onConfirm={async () => {
          const ok = await eliminarCobro(aEliminar.id)
          if (ok) setAEliminar(null)
        }}
        title="Eliminar cobro"
        message={`¿Eliminar el cobro de ${formatCurrency(aEliminar?.monto ?? 0)} del ${formatDate(
          aEliminar?.fecha_pago
        )}? Los montos del proyecto se recalcularán automáticamente.`}
      />
    </div>
  )
}
