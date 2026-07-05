import { memo, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { TriangleAlert } from 'lucide-react'
import KanbanBoard from '@/components/ui/KanbanBoard'
import { daysUntil, formatCurrency } from '@/utils/format'

const COLUMNAS = [
  { id: 'pendiente', label: 'Pendiente', color: 'bg-slate-400' },
  { id: 'en_progreso', label: 'En Progreso', color: 'bg-blue-500' },
  { id: 'completado', label: 'Completado', color: 'bg-emerald-500' },
  { id: 'pausado', label: 'Pausado', color: 'bg-amber-500' },
]

const ProyectoCard = memo(function ProyectoCard({ proyecto, onOpen }) {
  const pago = proyecto.pago
  const pagoVencido =
    pago &&
    pago.estado !== 'pagado' &&
    pago.proxima_fecha_cobro &&
    daysUntil(pago.proxima_fecha_cobro) < 0

  return (
    <div
      onClick={() => onOpen(proyecto.id)}
      className="cursor-grab rounded-lg border border-slate-200 bg-white p-3 shadow-sm transition-all duration-200 hover:shadow-md active:cursor-grabbing"
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-medium text-slate-800">{proyecto.nombre}</p>
        {pagoVencido && (
          <span
            className="flex shrink-0 items-center gap-1 rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-semibold text-red-700"
            title={`Pago vencido: ${formatCurrency(pago.monto_pendiente)} pendiente`}
          >
            <TriangleAlert className="h-3 w-3" />
            Pago vencido
          </span>
        )}
      </div>
      <p className="mt-0.5 text-xs text-slate-500">{proyecto.cliente?.nombre}</p>
      <div className="mt-3 flex items-center gap-2">
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200">
          <div
            className="h-full rounded-full bg-primary-800 transition-all duration-200"
            style={{ width: `${proyecto.avance}%` }}
          />
        </div>
        <span className="text-xs text-slate-500">{proyecto.avance}%</span>
      </div>
    </div>
  )
})

export default function ProyectosKanban({ proyectos, onMove }) {
  const navigate = useNavigate()
  const abrir = useCallback((id) => navigate(`/proyectos/${id}`), [navigate])

  return (
    <KanbanBoard
      columns={COLUMNAS}
      items={proyectos}
      getColumnId={(p) => p.estado}
      renderCard={(p) => <ProyectoCard proyecto={p} onOpen={abrir} />}
      onMove={(p, estado) => onMove(p.id, estado)}
    />
  )
}
