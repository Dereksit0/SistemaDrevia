import { memo, useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import KanbanBoard from '@/components/ui/KanbanBoard'
import Badge from '@/components/ui/Badge'
import ConfirmDialog from '@/components/ui/ConfirmDialog'
import TareaFormModal from './TareaFormModal'
import { PRIORIDAD_TAREA } from '@/utils/labels'

const COLUMNAS = [
  { id: 'pendiente', label: 'Pendiente', color: 'bg-slate-400' },
  { id: 'en_progreso', label: 'En Progreso', color: 'bg-blue-500' },
  { id: 'bloqueada', label: 'Bloqueada', color: 'bg-red-500' },
  { id: 'completada', label: 'Completada', color: 'bg-emerald-500' },
]

const TareaCard = memo(function TareaCard({ tarea, mostrarProyecto, onOpen, onDelete }) {
  const prioridad = PRIORIDAD_TAREA[tarea.prioridad] ?? PRIORIDAD_TAREA.normal
  return (
    <div
      onClick={() => onOpen(tarea)}
      className="group cursor-grab rounded-lg border border-slate-200 bg-white p-3 shadow-sm transition-all duration-200 hover:shadow-md active:cursor-grabbing"
    >
      <div className="flex items-start justify-between gap-2">
        <p
          className={`text-sm font-medium ${
            tarea.estado === 'completada' ? 'text-slate-400 line-through' : 'text-slate-800'
          }`}
        >
          {tarea.titulo}
        </p>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            onDelete(tarea)
          }}
          className="rounded p-1 text-slate-300 opacity-0 transition-all duration-200 hover:bg-red-50 hover:text-danger group-hover:opacity-100"
          aria-label={`Eliminar ${tarea.titulo}`}
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
      {mostrarProyecto && tarea.proyecto && (
        <p className="mt-0.5 truncate text-xs text-slate-500">{tarea.proyecto.nombre}</p>
      )}
      <div className="mt-2">
        <Badge variant={prioridad.variant}>{prioridad.label}</Badge>
      </div>
    </div>
  )
})

// Kanban de tareas reutilizable: tab de proyecto (con crear rápida) y vista global.
export default function TareasBoard({
  tareas,
  moverEstado,
  crear,
  actualizar,
  eliminar,
  mostrarProyecto = false,
  permitirCrear = true,
}) {
  const [tituloRapido, setTituloRapido] = useState('')
  const [editando, setEditando] = useState(null) // tarea | 'nueva' | null
  const [aEliminar, setAEliminar] = useState(null)

  const crearRapida = async (e) => {
    e.preventDefault()
    const titulo = tituloRapido.trim()
    if (!titulo) return
    const ok = await crear({ titulo, descripcion: '', estado: 'pendiente', prioridad: 'normal' })
    if (ok) setTituloRapido('')
  }

  const handleSubmit = async (values) =>
    editando && editando !== 'nueva' ? actualizar(editando.id, values) : crear(values)

  const handleEliminar = async () => {
    const ok = await eliminar(aEliminar.id)
    if (ok) setAEliminar(null)
  }

  return (
    <div className="space-y-4">
      {permitirCrear && (
        <form onSubmit={crearRapida} className="flex gap-2">
          <input
            type="text"
            value={tituloRapido}
            onChange={(e) => setTituloRapido(e.target.value)}
            placeholder="Crear tarea rápida: escribe el título y presiona Enter…"
            className="w-full max-w-md rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none transition-all duration-200 focus:border-primary-800 focus:ring-2 focus:ring-primary-800/20"
          />
          <button
            type="submit"
            className="flex shrink-0 items-center gap-1.5 rounded-lg bg-primary-800 px-3 py-2 text-sm font-medium text-white transition-all duration-200 hover:bg-primary-700"
          >
            <Plus className="h-4 w-4" />
            Agregar
          </button>
        </form>
      )}

      <KanbanBoard
        columns={COLUMNAS}
        items={tareas}
        getColumnId={(t) => t.estado}
        renderCard={(t) => (
          <TareaCard
            tarea={t}
            mostrarProyecto={mostrarProyecto}
            onOpen={setEditando}
            onDelete={setAEliminar}
          />
        )}
        onMove={(t, estado) => moverEstado(t.id, estado)}
      />

      <TareaFormModal
        open={editando !== null}
        onClose={() => setEditando(null)}
        onSubmit={handleSubmit}
        tarea={editando === 'nueva' ? null : editando}
      />

      <ConfirmDialog
        open={aEliminar !== null}
        onClose={() => setAEliminar(null)}
        onConfirm={handleEliminar}
        title="Eliminar tarea"
        message={`¿Eliminar la tarea "${aEliminar?.titulo}"? Esta acción no se puede deshacer.`}
      />
    </div>
  )
}
