import { useMemo, useState } from 'react'
import { Plus, Receipt, Trash2, TrendingDown, TrendingUp } from 'lucide-react'
import { useGastos } from '@/hooks/useGastos'
import { formatCurrency, formatDate } from '@/utils/format'
import { CATEGORIA_GASTO } from '@/utils/labels'
import ErrorState from '@/components/ui/ErrorState'
import ConfirmDialog from '@/components/ui/ConfirmDialog'
import { CardSkeleton } from '@/components/ui/Skeleton'
import GastoFormModal from '@/components/gastos/GastoFormModal'

export default function TabGastos({ proyectoId, presupuesto }) {
  const { gastos, loading, error, refetch, crear, eliminar } = useGastos(proyectoId)
  const [modal, setModal] = useState(false)
  const [aEliminar, setAEliminar] = useState(null)

  const totalGastos = useMemo(
    () => gastos.reduce((acc, g) => acc + (Number(g.monto) || 0), 0),
    [gastos]
  )
  const rentabilidad = (Number(presupuesto) || 0) - totalGastos
  const positiva = rentabilidad >= 0

  if (loading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2">
        <CardSkeleton />
        <CardSkeleton />
      </div>
    )
  }
  if (error) return <ErrorState message={error} onRetry={refetch} />

  return (
    <div className="space-y-6">
      {/* Rentabilidad prominente */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <Receipt className="h-4 w-4" />
            Total gastos
          </div>
          <p className="mt-2 text-2xl font-bold text-danger">{formatCurrency(totalGastos)}</p>
        </div>
        <div
          className={`rounded-lg border p-5 shadow-sm ${
            positiva ? 'border-emerald-200 bg-emerald-50' : 'border-red-200 bg-red-50'
          }`}
        >
          <div className="flex items-center gap-2 text-sm text-slate-600">
            {positiva ? (
              <TrendingUp className="h-4 w-4 text-success" />
            ) : (
              <TrendingDown className="h-4 w-4 text-danger" />
            )}
            Rentabilidad (presupuesto − gastos)
          </div>
          <p className={`mt-2 text-2xl font-bold ${positiva ? 'text-success' : 'text-danger'}`}>
            {formatCurrency(rentabilidad)}
          </p>
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setModal(true)}
          className="flex items-center gap-2 rounded-lg bg-primary-800 px-4 py-2 text-sm font-medium text-white transition-all duration-200 hover:bg-primary-700"
        >
          <Plus className="h-4 w-4" />
          Agregar gasto
        </button>
      </div>

      <section className="rounded-lg border border-slate-200 bg-white shadow-sm">
        <h3 className="border-b border-slate-200 px-6 py-4 text-sm font-semibold text-primary-800">
          Gastos del proyecto ({gastos.length})
        </h3>
        {gastos.length === 0 ? (
          <p className="px-6 py-8 text-center text-sm text-slate-500">
            Sin gastos registrados. ¡Buena señal para la rentabilidad!
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <th className="px-4 py-3">Descripción</th>
                  <th className="px-4 py-3">Categoría</th>
                  <th className="hidden px-4 py-3 sm:table-cell">Fecha</th>
                  <th className="px-4 py-3 text-right">Monto</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody>
                {gastos.map((g) => (
                  <tr key={g.id} className="border-b border-slate-100 last:border-0">
                    <td className="px-4 py-3 text-sm font-medium text-slate-800">{g.descripcion}</td>
                    <td className="px-4 py-3 text-sm text-slate-600">
                      {CATEGORIA_GASTO[g.categoria] ?? g.categoria}
                    </td>
                    <td className="hidden px-4 py-3 text-sm text-slate-600 sm:table-cell">
                      {formatDate(g.fecha)}
                    </td>
                    <td className="px-4 py-3 text-right text-sm font-semibold text-danger">
                      −{formatCurrency(g.monto)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setAEliminar(g)}
                        className="rounded-lg p-1.5 text-slate-400 transition-all duration-200 hover:bg-red-50 hover:text-danger"
                        aria-label={`Eliminar ${g.descripcion}`}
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

      <GastoFormModal open={modal} onClose={() => setModal(false)} onSubmit={crear} />

      <ConfirmDialog
        open={aEliminar !== null}
        onClose={() => setAEliminar(null)}
        onConfirm={async () => {
          const ok = await eliminar(aEliminar.id)
          if (ok) setAEliminar(null)
        }}
        title="Eliminar gasto"
        message={`¿Eliminar el gasto "${aEliminar?.descripcion}" de ${formatCurrency(
          aEliminar?.monto ?? 0
        )}?`}
      />
    </div>
  )
}
