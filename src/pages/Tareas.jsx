import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CheckSquare, Flame } from 'lucide-react'
import { useTareas } from '@/hooks/useTareas'
import EmptyState from '@/components/ui/EmptyState'
import ErrorState from '@/components/ui/ErrorState'
import Badge from '@/components/ui/Badge'
import { TableSkeleton } from '@/components/ui/Skeleton'
import TareasBoard from '@/components/tareas/TareasBoard'
import { PRIORIDAD_TAREA } from '@/utils/labels'

const SELECT =
  'rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none transition-all duration-200 focus:border-primary-800 focus:ring-2 focus:ring-primary-800/20'

// Vista global: todas las tareas de todos los proyectos.
export default function Tareas() {
  const navigate = useNavigate()
  const { tareas, loading, error, refetch, crear, actualizar, eliminar, moverEstado } = useTareas()

  const [filtroProyecto, setFiltroProyecto] = useState('')
  const [filtroPrioridad, setFiltroPrioridad] = useState('')
  const [soloUrgentes, setSoloUrgentes] = useState(false)

  const proyectosUnicos = useMemo(() => {
    const map = new Map()
    for (const t of tareas) {
      if (t.proyecto) map.set(t.proyecto.id, t.proyecto.nombre)
    }
    return [...map.entries()].sort((a, b) => a[1].localeCompare(b[1]))
  }, [tareas])

  const urgentes = useMemo(
    () =>
      tareas.filter(
        (t) => ['alta', 'critica'].includes(t.prioridad) && t.estado !== 'completada'
      ),
    [tareas]
  )

  const filtradas = useMemo(
    () =>
      tareas.filter(
        (t) =>
          (!filtroProyecto || t.proyecto_id === filtroProyecto) &&
          (!filtroPrioridad || t.prioridad === filtroPrioridad) &&
          (!soloUrgentes ||
            (['alta', 'critica'].includes(t.prioridad) && t.estado !== 'completada'))
      ),
    [tareas, filtroProyecto, filtroPrioridad, soloUrgentes]
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-primary-800">Tareas</h1>
          <p className="text-sm text-slate-500">Todas las tareas de todos tus proyectos</p>
        </div>
        {urgentes.length > 0 && (
          <button
            type="button"
            onClick={() => setSoloUrgentes((v) => !v)}
            className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition-all duration-200 ${
              soloUrgentes
                ? 'border-red-300 bg-red-50 text-red-700'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Flame className={`h-4 w-4 ${soloUrgentes ? 'text-danger' : 'text-warning'}`} />
            Mis tareas urgentes
            <Badge variant="red">{urgentes.length}</Badge>
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <select
          value={filtroProyecto}
          onChange={(e) => setFiltroProyecto(e.target.value)}
          className={SELECT}
          aria-label="Filtrar por proyecto"
        >
          <option value="">Todos los proyectos</option>
          {proyectosUnicos.map(([id, nombre]) => (
            <option key={id} value={id}>
              {nombre}
            </option>
          ))}
        </select>
        <select
          value={filtroPrioridad}
          onChange={(e) => setFiltroPrioridad(e.target.value)}
          className={SELECT}
          aria-label="Filtrar por prioridad"
        >
          <option value="">Todas las prioridades</option>
          {Object.entries(PRIORIDAD_TAREA).map(([value, { label }]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <TableSkeleton rows={4} cols={4} />
      ) : error ? (
        <ErrorState message={error} onRetry={refetch} />
      ) : tareas.length === 0 ? (
        <EmptyState
          icon={CheckSquare}
          title="No hay tareas todavía"
          description="Las tareas se crean dentro de cada proyecto, en la pestaña Tareas."
          actionLabel="Ir a proyectos"
          onAction={() => navigate('/proyectos')}
        />
      ) : filtradas.length === 0 ? (
        <EmptyState
          icon={CheckSquare}
          title="Sin resultados"
          description="Ninguna tarea coincide con los filtros seleccionados."
        />
      ) : (
        <TareasBoard
          tareas={filtradas}
          moverEstado={moverEstado}
          crear={crear}
          actualizar={actualizar}
          eliminar={eliminar}
          mostrarProyecto
          permitirCrear={false}
        />
      )}
    </div>
  )
}
