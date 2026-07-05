import { useCallback, useMemo, useState } from 'react'
import { CalendarDays, FolderKanban, LayoutList, Plus, SquareKanban } from 'lucide-react'
import { useProyectos } from '@/hooks/useProyectos'
import { useRealtime } from '@/hooks/useRealtime'
import EmptyState from '@/components/ui/EmptyState'
import ErrorState from '@/components/ui/ErrorState'
import ConfirmDialog from '@/components/ui/ConfirmDialog'
import { TableSkeleton } from '@/components/ui/Skeleton'
import ProyectoFormModal from '@/components/proyectos/ProyectoFormModal'
import ProyectosLista from '@/components/proyectos/ProyectosLista'
import ProyectosKanban from '@/components/proyectos/ProyectosKanban'
import ProyectosCalendario from '@/components/proyectos/ProyectosCalendario'
import { ESTADO_PROYECTO, TIPO_PROYECTO } from '@/utils/labels'

const VISTAS = [
  { id: 'lista', label: 'Lista', icon: LayoutList },
  { id: 'kanban', label: 'Kanban', icon: SquareKanban },
  { id: 'calendario', label: 'Calendario', icon: CalendarDays },
]

const SELECT =
  'rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none transition-all duration-200 focus:border-primary-800 focus:ring-2 focus:ring-primary-800/20'

export default function Proyectos() {
  const { proyectos, loading, error, refetch, crear, actualizar, eliminar, moverEstado } =
    useProyectos()

  const [vista, setVista] = useState('lista')
  const [filtroEstado, setFiltroEstado] = useState('')
  const [filtroTipo, setFiltroTipo] = useState('')
  const [filtroCliente, setFiltroCliente] = useState('')
  const [modal, setModal] = useState(null) // null | { proyecto?: obj }
  const [aEliminar, setAEliminar] = useState(null)

  // Realtime SOLO en el Kanban (estándar del proyecto: no saturar conexiones)
  const refetchSilencioso = useCallback(() => refetch({ silencioso: true }), [refetch])
  useRealtime(['proyectos', 'pagos'], refetchSilencioso, vista === 'kanban')

  const clientesUnicos = useMemo(() => {
    const map = new Map()
    for (const p of proyectos) {
      if (p.cliente) map.set(p.cliente.id, p.cliente.nombre)
    }
    return [...map.entries()].sort((a, b) => a[1].localeCompare(b[1]))
  }, [proyectos])

  const filtrados = useMemo(
    () =>
      proyectos.filter(
        (p) =>
          (!filtroEstado || p.estado === filtroEstado) &&
          (!filtroTipo || p.tipo === filtroTipo) &&
          (!filtroCliente || p.cliente_id === filtroCliente)
      ),
    [proyectos, filtroEstado, filtroTipo, filtroCliente]
  )

  const abrirEditar = useCallback((proyecto) => setModal({ proyecto }), [])
  const pedirEliminar = useCallback((proyecto) => setAEliminar(proyecto), [])

  const handleSubmit = async (values) =>
    modal?.proyecto ? actualizar(modal.proyecto.id, values) : crear(values)

  const handleEliminar = async () => {
    const ok = await eliminar(aEliminar.id)
    if (ok) setAEliminar(null)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-primary-800">Proyectos</h1>
          <p className="text-sm text-slate-500">Controla el avance de todos tus proyectos</p>
        </div>
        <button
          type="button"
          onClick={() => setModal({})}
          className="flex items-center gap-2 rounded-lg bg-primary-800 px-4 py-2 text-sm font-medium text-white transition-all duration-200 hover:bg-primary-700"
        >
          <Plus className="h-4 w-4" />
          Nuevo Proyecto
        </button>
      </div>

      {/* Tabs de vista + filtros */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex rounded-lg border border-slate-200 bg-white p-1 shadow-sm">
          {VISTAS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setVista(id)}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-all duration-200 ${
                vista === id
                  ? 'bg-primary-800 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            value={filtroEstado}
            onChange={(e) => setFiltroEstado(e.target.value)}
            className={SELECT}
            aria-label="Filtrar por estado"
          >
            <option value="">Todos los estados</option>
            {Object.entries(ESTADO_PROYECTO).map(([value, { label }]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <select
            value={filtroTipo}
            onChange={(e) => setFiltroTipo(e.target.value)}
            className={SELECT}
            aria-label="Filtrar por tipo"
          >
            <option value="">Todos los tipos</option>
            {Object.entries(TIPO_PROYECTO).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <select
            value={filtroCliente}
            onChange={(e) => setFiltroCliente(e.target.value)}
            className={SELECT}
            aria-label="Filtrar por cliente"
          >
            <option value="">Todos los clientes</option>
            {clientesUnicos.map(([id, nombre]) => (
              <option key={id} value={id}>
                {nombre}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <TableSkeleton rows={6} cols={6} />
      ) : error ? (
        <ErrorState message={error} onRetry={refetch} />
      ) : proyectos.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="Aún no tienes proyectos"
          description="Crea tu primer proyecto: al hacerlo se genera automáticamente su registro de pago para llevar el control de cobros."
          actionLabel="Crear primer proyecto"
          onAction={() => setModal({})}
        />
      ) : filtrados.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="Sin resultados"
          description="Ningún proyecto coincide con los filtros seleccionados."
        />
      ) : vista === 'lista' ? (
        <ProyectosLista proyectos={filtrados} onEdit={abrirEditar} onDelete={pedirEliminar} />
      ) : vista === 'kanban' ? (
        <ProyectosKanban proyectos={filtrados} onMove={moverEstado} />
      ) : (
        <ProyectosCalendario proyectos={filtrados} />
      )}

      <ProyectoFormModal
        open={modal !== null}
        onClose={() => setModal(null)}
        onSubmit={handleSubmit}
        proyecto={modal?.proyecto ?? null}
      />

      <ConfirmDialog
        open={aEliminar !== null}
        onClose={() => setAEliminar(null)}
        onConfirm={handleEliminar}
        title="Eliminar proyecto"
        message={`¿Eliminar "${aEliminar?.nombre}"? Se eliminarán también sus tareas, pagos, gastos y archivos. Esta acción no se puede deshacer.`}
      />
    </div>
  )
}
