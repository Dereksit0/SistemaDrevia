import {
  DndContext,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from '@dnd-kit/core'

// Tablero Kanban genérico (proyectos y tareas comparten la mecánica).
// columns: [{ id, label, color }] — color es una clase bg-* para el punto.
// onMove(item, columnId) se llama al soltar en otra columna.

function Column({ id, label, color, count, children }) {
  const { setNodeRef, isOver } = useDroppable({ id })
  return (
    <div
      ref={setNodeRef}
      className={`flex min-h-48 flex-col rounded-lg border bg-slate-100/60 transition-all duration-200 ${
        isOver ? 'border-primary-800 ring-2 ring-primary-800/20' : 'border-slate-200'
      }`}
    >
      <div className="flex items-center gap-2 border-b border-slate-200 px-3 py-2.5">
        <span className={`h-2 w-2 rounded-full ${color}`} />
        <span className="text-sm font-semibold text-slate-700">{label}</span>
        <span className="ml-auto rounded-full bg-slate-200 px-2 py-0.5 text-xs text-slate-600">
          {count}
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-2">{children}</div>
    </div>
  )
}

function DraggableCard({ id, children }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id })
  const style = transform
    ? { transform: `translate(${transform.x}px, ${transform.y}px)` }
    : undefined
  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      className={`touch-none ${isDragging ? 'relative z-20 opacity-80' : ''}`}
    >
      {children}
    </div>
  )
}

export default function KanbanBoard({ columns, items, getColumnId, renderCard, onMove }) {
  // distance: 5 permite distinguir click (abrir) de drag (mover)
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }))

  const handleDragEnd = ({ active, over }) => {
    if (!over) return
    const item = items.find((i) => i.id === active.id)
    if (item && getColumnId(item) !== over.id) onMove(item, over.id)
  }

  return (
    <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {columns.map((col) => {
          const colItems = items.filter((i) => getColumnId(i) === col.id)
          return (
            <Column key={col.id} id={col.id} label={col.label} color={col.color} count={colItems.length}>
              {colItems.map((item) => (
                <DraggableCard key={item.id} id={item.id}>
                  {renderCard(item)}
                </DraggableCard>
              ))}
            </Column>
          )
        })}
      </div>
    </DndContext>
  )
}
