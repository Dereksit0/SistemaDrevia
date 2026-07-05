import { memo, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowDown, ArrowUp, ArrowUpDown, Pencil, Trash2 } from 'lucide-react'
import Badge from '@/components/ui/Badge'
import { formatCurrency, formatDate, daysUntil } from '@/utils/format'
import { ESTADO_PROYECTO, TIPO_PROYECTO } from '@/utils/labels'

const ProyectoRow = memo(function ProyectoRow({ proyecto, onOpen, onEdit, onDelete }) {
  const estado = ESTADO_PROYECTO[proyecto.estado] ?? ESTADO_PROYECTO.pendiente
  const dias = daysUntil(proyecto.fecha_entrega_estimada)
  const entregaVencida = dias !== null && dias < 0 && proyecto.estado !== 'completado'

  return (
    <tr
      onClick={() => onOpen(proyecto.id)}
      className="cursor-pointer border-b border-slate-100 transition-all duration-200 last:border-0 hover:bg-slate-50"
    >
      <td className="px-4 py-3">
        <p className="text-sm font-medium text-slate-800">{proyecto.nombre}</p>
        <p className="text-xs text-slate-500 sm:hidden">{proyecto.cliente?.nombre}</p>
      </td>
      <td className="hidden px-4 py-3 text-sm text-slate-600 sm:table-cell">
        {proyecto.cliente?.nombre ?? '—'}
      </td>
      <td className="hidden px-4 py-3 text-sm text-slate-600 lg:table-cell">
        {TIPO_PROYECTO[proyecto.tipo] ?? proyecto.tipo}
      </td>
      <td className="px-4 py-3">
        <Badge variant={estado.variant}>{estado.label}</Badge>
      </td>
      <td className="hidden px-4 py-3 md:table-cell">
        <div className="flex items-center gap-2">
          <div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-200">
            <div
              className="h-full rounded-full bg-primary-800 transition-all duration-200"
              style={{ width: `${proyecto.avance}%` }}
            />
          </div>
          <span className="text-xs text-slate-500">{proyecto.avance}%</span>
        </div>
      </td>
      <td className="hidden px-4 py-3 text-sm text-slate-600 md:table-cell">
        {formatCurrency(proyecto.presupuesto_total)}
      </td>
      <td
        className={`hidden px-4 py-3 text-sm sm:table-cell ${
          entregaVencida ? 'font-medium text-danger' : 'text-slate-600'
        }`}
      >
        {formatDate(proyecto.fecha_entrega_estimada)}
      </td>
      <td className="px-4 py-3">
        <div className="flex justify-end gap-1">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              onEdit(proyecto)
            }}
            className="rounded-lg p-1.5 text-slate-400 transition-all duration-200 hover:bg-slate-100 hover:text-primary-800"
            aria-label={`Editar ${proyecto.nombre}`}
          >
            <Pencil className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              onDelete(proyecto)
            }}
            className="rounded-lg p-1.5 text-slate-400 transition-all duration-200 hover:bg-red-50 hover:text-danger"
            aria-label={`Eliminar ${proyecto.nombre}`}
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </td>
    </tr>
  )
})

const COLUMNAS = [
  { campo: 'nombre', label: 'Proyecto', clase: '' },
  { campo: 'cliente', label: 'Cliente', clase: 'hidden sm:table-cell' },
  { campo: 'tipo', label: 'Tipo', clase: 'hidden lg:table-cell' },
  { campo: 'estado', label: 'Estado', clase: '' },
  { campo: 'avance', label: 'Avance', clase: 'hidden md:table-cell' },
  { campo: 'presupuesto_total', label: 'Presupuesto', clase: 'hidden md:table-cell' },
  { campo: 'fecha_entrega_estimada', label: 'Entrega', clase: 'hidden sm:table-cell' },
]

function valorOrden(p, campo) {
  if (campo === 'cliente') return p.cliente?.nombre ?? ''
  if (campo === 'presupuesto_total' || campo === 'avance') return Number(p[campo]) || 0
  return p[campo] ?? ''
}

export default function ProyectosLista({ proyectos, onEdit, onDelete }) {
  const navigate = useNavigate()
  const [orden, setOrden] = useState({ campo: 'fecha_entrega_estimada', asc: true })

  const ordenados = useMemo(() => {
    const arr = [...proyectos]
    arr.sort((a, b) => {
      const va = valorOrden(a, orden.campo)
      const vb = valorOrden(b, orden.campo)
      if (va === vb) return 0
      // nulls/vacíos al final
      if (va === '' || va === null) return 1
      if (vb === '' || vb === null) return -1
      return (va < vb ? -1 : 1) * (orden.asc ? 1 : -1)
    })
    return arr
  }, [proyectos, orden])

  const toggleOrden = (campo) =>
    setOrden((prev) => ({ campo, asc: prev.campo === campo ? !prev.asc : true }))

  return (
    <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white shadow-sm">
      <table className="w-full">
        <thead>
          <tr className="border-b border-slate-200 bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
            {COLUMNAS.map((col) => (
              <th key={col.campo} className={`px-4 py-3 ${col.clase}`}>
                <button
                  type="button"
                  onClick={() => toggleOrden(col.campo)}
                  className="flex items-center gap-1 uppercase transition-all duration-200 hover:text-primary-800"
                >
                  {col.label}
                  {orden.campo === col.campo ? (
                    orden.asc ? (
                      <ArrowUp className="h-3 w-3" />
                    ) : (
                      <ArrowDown className="h-3 w-3" />
                    )
                  ) : (
                    <ArrowUpDown className="h-3 w-3 opacity-40" />
                  )}
                </button>
              </th>
            ))}
            <th className="px-4 py-3" />
          </tr>
        </thead>
        <tbody>
          {ordenados.map((p) => (
            <ProyectoRow
              key={p.id}
              proyecto={p}
              onOpen={(id) => navigate(`/proyectos/${id}`)}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ))}
        </tbody>
      </table>
    </div>
  )
}
