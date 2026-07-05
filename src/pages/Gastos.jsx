import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarDays, Layers, Plus, Receipt, Trash2 } from 'lucide-react'
import { useGastos } from '@/hooks/useGastos'
import { formatCurrency, formatDate } from '@/utils/format'
import { CATEGORIA_GASTO } from '@/utils/labels'
import Badge from '@/components/ui/Badge'
import EmptyState from '@/components/ui/EmptyState'
import ErrorState from '@/components/ui/ErrorState'
import ConfirmDialog from '@/components/ui/ConfirmDialog'
import { CardSkeleton, TableSkeleton } from '@/components/ui/Skeleton'
import GastoFormModal from '@/components/gastos/GastoFormModal'

function esDelMesActual(fecha) {
  if (!fecha) return false
  const hoy = new Date()
  const [y, m] = fecha.slice(0, 10).split('-').map(Number)
  return y === hoy.getFullYear() && m === hoy.getMonth() + 1
}

function TablaGastos({ gastos, onDelete }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr className="border-b border-slate-200 bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
            <th className="px-4 py-3">Descripción</th>
            <th className="hidden px-4 py-3 sm:table-cell">Proyecto</th>
            <th className="px-4 py-3">Categoría</th>
            <th className="hidden px-4 py-3 md:table-cell">Fecha</th>
            <th className="px-4 py-3 text-right">Monto</th>
            <th className="px-4 py-3" />
          </tr>
        </thead>
        <tbody>
          {gastos.map((g) => (
            <tr key={g.id} className="border-b border-slate-100 last:border-0">
              <td className="px-4 py-3 text-sm font-medium text-slate-800">{g.descripcion}</td>
              <td className="hidden px-4 py-3 text-sm sm:table-cell">
                {g.proyecto ? (
                  <Link
                    to={`/proyectos/${g.proyecto.id}`}
                    className="text-primary-800 transition-all duration-200 hover:underline"
                  >
                    {g.proyecto.nombre}
                  </Link>
                ) : (
                  '—'
                )}
              </td>
              <td className="px-4 py-3">
                <Badge variant="slate">{CATEGORIA_GASTO[g.categoria] ?? g.categoria}</Badge>
              </td>
              <td className="hidden px-4 py-3 text-sm text-slate-600 md:table-cell">
                {formatDate(g.fecha)}
              </td>
              <td className="px-4 py-3 text-right text-sm font-semibold text-danger">
                −{formatCurrency(g.monto)}
              </td>
              <td className="px-4 py-3 text-right">
                <button
                  type="button"
                  onClick={() => onDelete(g)}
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
  )
}

export default function Gastos() {
  const { gastos, loading, error, refetch, crear, eliminar } = useGastos()
  const [modal, setModal] = useState(false)
  const [agrupar, setAgrupar] = useState(false)
  const [aEliminar, setAEliminar] = useState(null)

  const totalMes = useMemo(
    () =>
      gastos.filter((g) => esDelMesActual(g.fecha)).reduce((acc, g) => acc + Number(g.monto), 0),
    [gastos]
  )
  const totalGeneral = useMemo(
    () => gastos.reduce((acc, g) => acc + Number(g.monto), 0),
    [gastos]
  )

  const porCategoria = useMemo(() => {
    const grupos = {}
    for (const g of gastos) {
      ;(grupos[g.categoria] ??= []).push(g)
    }
    return Object.entries(grupos).sort(
      (a, b) =>
        b[1].reduce((s, g) => s + Number(g.monto), 0) -
        a[1].reduce((s, g) => s + Number(g.monto), 0)
    )
  }, [gastos])

  const handleCrear = async ({ proyecto_id, ...values }) => {
    return crear({ proyecto_id, ...values })
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-primary-800">Gastos</h1>
          <p className="text-sm text-slate-500">Todos los gastos de todos los proyectos</p>
        </div>
        <button
          type="button"
          onClick={() => setModal(true)}
          className="flex items-center gap-2 rounded-lg bg-primary-800 px-4 py-2 text-sm font-medium text-white transition-all duration-200 hover:bg-primary-700"
        >
          <Plus className="h-4 w-4" />
          Agregar gasto
        </button>
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-5 shadow-sm">
            <div className="flex items-center gap-2 text-sm text-slate-600">
              <CalendarDays className="h-4 w-4 text-warning" />
              Gastos del mes actual
            </div>
            <p className="mt-2 text-2xl font-bold text-warning">{formatCurrency(totalMes)}</p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <Receipt className="h-4 w-4" />
              Total histórico
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-800">{formatCurrency(totalGeneral)}</p>
          </div>
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setAgrupar((v) => !v)}
          className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition-all duration-200 ${
            agrupar
              ? 'border-primary-800 bg-primary-800 text-white'
              : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
          }`}
        >
          <Layers className="h-4 w-4" />
          Agrupar por categoría
        </button>
      </div>

      {loading ? (
        <TableSkeleton rows={6} cols={5} />
      ) : error ? (
        <ErrorState message={error} onRetry={refetch} />
      ) : gastos.length === 0 ? (
        <EmptyState
          icon={Receipt}
          title="Sin gastos registrados"
          description="Registra los gastos de tus proyectos para calcular la rentabilidad real."
          actionLabel="Agregar primer gasto"
          onAction={() => setModal(true)}
        />
      ) : agrupar ? (
        <div className="space-y-4">
          {porCategoria.map(([categoria, items]) => (
            <section
              key={categoria}
              className="rounded-lg border border-slate-200 bg-white shadow-sm"
            >
              <div className="flex items-center justify-between border-b border-slate-200 px-6 py-3">
                <h3 className="text-sm font-semibold text-primary-800">
                  {CATEGORIA_GASTO[categoria] ?? categoria} ({items.length})
                </h3>
                <span className="text-sm font-bold text-danger">
                  −{formatCurrency(items.reduce((s, g) => s + Number(g.monto), 0))}
                </span>
              </div>
              <TablaGastos gastos={items} onDelete={setAEliminar} />
            </section>
          ))}
        </div>
      ) : (
        <div className="rounded-lg border border-slate-200 bg-white shadow-sm">
          <TablaGastos gastos={gastos} onDelete={setAEliminar} />
        </div>
      )}

      <GastoFormModal open={modal} onClose={() => setModal(false)} onSubmit={handleCrear} conProyecto />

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
