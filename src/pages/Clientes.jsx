import { memo, useCallback, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Pencil, Plus, Search, Trash2, Users } from 'lucide-react'
import { useClientes } from '@/hooks/useClientes'
import { useDebounce } from '@/hooks/useDebounce'
import Badge from '@/components/ui/Badge'
import EmptyState from '@/components/ui/EmptyState'
import ErrorState from '@/components/ui/ErrorState'
import ConfirmDialog from '@/components/ui/ConfirmDialog'
import { TableSkeleton } from '@/components/ui/Skeleton'
import ClienteFormModal from '@/components/clientes/ClienteFormModal'

// Fila memoizada para evitar re-renders al escribir en la búsqueda
const ClienteRow = memo(function ClienteRow({ cliente, onOpen, onEdit, onDelete }) {
  return (
    <tr
      onClick={() => onOpen(cliente.id)}
      className="cursor-pointer border-b border-slate-100 transition-all duration-200 last:border-0 hover:bg-slate-50"
    >
      <td className="px-4 py-3 text-sm font-medium text-slate-800">{cliente.nombre}</td>
      <td className="hidden px-4 py-3 text-sm text-slate-600 sm:table-cell">
        {cliente.empresa || '—'}
      </td>
      <td className="hidden px-4 py-3 text-sm text-slate-600 md:table-cell">
        {cliente.email || '—'}
      </td>
      <td className="hidden px-4 py-3 text-sm text-slate-600 lg:table-cell">
        {cliente.telefono || '—'}
      </td>
      <td className="px-4 py-3 text-center text-sm text-slate-600">{cliente.total_proyectos}</td>
      <td className="px-4 py-3">
        <Badge variant={cliente.estado === 'activo' ? 'green' : 'slate'}>{cliente.estado}</Badge>
      </td>
      <td className="px-4 py-3">
        <div className="flex justify-end gap-1">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              onEdit(cliente)
            }}
            className="rounded-lg p-1.5 text-slate-400 transition-all duration-200 hover:bg-slate-100 hover:text-primary-800"
            aria-label={`Editar ${cliente.nombre}`}
          >
            <Pencil className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              onDelete(cliente)
            }}
            className="rounded-lg p-1.5 text-slate-400 transition-all duration-200 hover:bg-red-50 hover:text-danger"
            aria-label={`Eliminar ${cliente.nombre}`}
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </td>
    </tr>
  )
})

export default function Clientes() {
  const navigate = useNavigate()
  const { clientes, loading, error, refetch, crear, actualizar, eliminar } = useClientes()

  const [busqueda, setBusqueda] = useState('')
  const busquedaDebounced = useDebounce(busqueda)
  const [modal, setModal] = useState(null) // null | { cliente?: obj }
  const [aEliminar, setAEliminar] = useState(null)

  const filtrados = useMemo(() => {
    const q = busquedaDebounced.trim().toLowerCase()
    if (!q) return clientes
    return clientes.filter(
      (c) =>
        c.nombre.toLowerCase().includes(q) || (c.empresa ?? '').toLowerCase().includes(q)
    )
  }, [clientes, busquedaDebounced])

  const abrirDetalle = useCallback((id) => navigate(`/clientes/${id}`), [navigate])
  const abrirEditar = useCallback((cliente) => setModal({ cliente }), [])
  const pedirEliminar = useCallback((cliente) => setAEliminar(cliente), [])

  const handleSubmit = async (values) =>
    modal?.cliente ? actualizar(modal.cliente.id, values) : crear(values)

  const handleEliminar = async () => {
    const ok = await eliminar(aEliminar.id)
    if (ok) setAEliminar(null)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-primary-800">Clientes</h1>
          <p className="text-sm text-slate-500">Gestiona tu cartera de clientes</p>
        </div>
        <button
          type="button"
          onClick={() => setModal({})}
          className="flex items-center gap-2 rounded-lg bg-primary-800 px-4 py-2 text-sm font-medium text-white transition-all duration-200 hover:bg-primary-700"
        >
          <Plus className="h-4 w-4" />
          Nuevo Cliente
        </button>
      </div>

      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          placeholder="Buscar por nombre o empresa…"
          className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm outline-none transition-all duration-200 focus:border-primary-800 focus:ring-2 focus:ring-primary-800/20"
        />
      </div>

      {loading ? (
        <TableSkeleton rows={6} cols={6} />
      ) : error ? (
        <ErrorState message={error} onRetry={refetch} />
      ) : clientes.length === 0 ? (
        <EmptyState
          icon={Users}
          title="Aún no tienes clientes"
          description="Registra tu primer cliente para empezar a crear proyectos y llevar el control de tus cobros."
          actionLabel="Crear primer cliente"
          onAction={() => setModal({})}
        />
      ) : filtrados.length === 0 ? (
        <EmptyState
          icon={Search}
          title="Sin resultados"
          description={`Ningún cliente coincide con "${busquedaDebounced}".`}
        />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white shadow-sm">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                <th className="px-4 py-3">Nombre</th>
                <th className="hidden px-4 py-3 sm:table-cell">Empresa</th>
                <th className="hidden px-4 py-3 md:table-cell">Email</th>
                <th className="hidden px-4 py-3 lg:table-cell">Teléfono</th>
                <th className="px-4 py-3 text-center">Proyectos</th>
                <th className="px-4 py-3">Estado</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {filtrados.map((cliente) => (
                <ClienteRow
                  key={cliente.id}
                  cliente={cliente}
                  onOpen={abrirDetalle}
                  onEdit={abrirEditar}
                  onDelete={pedirEliminar}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ClienteFormModal
        open={modal !== null}
        onClose={() => setModal(null)}
        onSubmit={handleSubmit}
        cliente={modal?.cliente ?? null}
      />

      <ConfirmDialog
        open={aEliminar !== null}
        onClose={() => setAEliminar(null)}
        onConfirm={handleEliminar}
        title="Eliminar cliente"
        message={`¿Eliminar a "${aEliminar?.nombre}"? Se eliminarán también todos sus proyectos, tareas, pagos y gastos asociados. Esta acción no se puede deshacer.`}
      />
    </div>
  )
}
