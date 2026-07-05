import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  isToday,
  startOfMonth,
  startOfWeek,
} from 'date-fns'
import { es } from 'date-fns/locale'
import { ESTADO_PROYECTO } from '@/utils/labels'

const DIAS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']

const CHIP_COLOR = {
  pendiente: 'bg-slate-200 text-slate-700',
  en_progreso: 'bg-blue-100 text-blue-700',
  completado: 'bg-emerald-100 text-emerald-700',
  pausado: 'bg-amber-100 text-amber-800',
}

// Proyectos posicionados en su fecha_entrega_estimada
export default function ProyectosCalendario({ proyectos }) {
  const navigate = useNavigate()
  const [mes, setMes] = useState(() => startOfMonth(new Date()))

  const dias = useMemo(
    () =>
      eachDayOfInterval({
        start: startOfWeek(startOfMonth(mes), { weekStartsOn: 1 }),
        end: endOfWeek(endOfMonth(mes), { weekStartsOn: 1 }),
      }),
    [mes]
  )

  const porFecha = useMemo(() => {
    const map = {}
    for (const p of proyectos) {
      if (!p.fecha_entrega_estimada) continue
      const key = p.fecha_entrega_estimada.slice(0, 10)
      ;(map[key] ??= []).push(p)
    }
    return map
  }, [proyectos])

  return (
    <div className="rounded-lg border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
        <h3 className="text-sm font-semibold capitalize text-primary-800">
          {format(mes, 'MMMM yyyy', { locale: es })}
        </h3>
        <div className="flex gap-1">
          <button
            type="button"
            onClick={() => setMes((m) => addMonths(m, -1))}
            className="rounded-lg p-1.5 text-slate-500 transition-all duration-200 hover:bg-slate-100"
            aria-label="Mes anterior"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setMes(startOfMonth(new Date()))}
            className="rounded-lg px-2 py-1 text-xs font-medium text-slate-600 transition-all duration-200 hover:bg-slate-100"
          >
            Hoy
          </button>
          <button
            type="button"
            onClick={() => setMes((m) => addMonths(m, 1))}
            className="rounded-lg p-1.5 text-slate-500 transition-all duration-200 hover:bg-slate-100"
            aria-label="Mes siguiente"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50 text-center text-xs font-semibold uppercase text-slate-500">
        {DIAS.map((d) => (
          <div key={d} className="py-2">
            {d}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7">
        {dias.map((dia) => {
          const key = format(dia, 'yyyy-MM-dd')
          const delMes = isSameMonth(dia, mes)
          const hoy = isToday(dia)
          const items = porFecha[key] ?? []
          return (
            <div
              key={key}
              className={`min-h-24 border-b border-r border-slate-100 p-1.5 ${
                delMes ? 'bg-white' : 'bg-slate-50/70'
              }`}
            >
              <span
                className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs ${
                  hoy
                    ? 'bg-primary-800 font-semibold text-white'
                    : delMes
                      ? 'text-slate-700'
                      : 'text-slate-400'
                }`}
              >
                {format(dia, 'd')}
              </span>
              <div className="mt-1 space-y-1">
                {items.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => navigate(`/proyectos/${p.id}`)}
                    title={`${p.nombre} — ${ESTADO_PROYECTO[p.estado]?.label ?? p.estado}`}
                    className={`block w-full truncate rounded px-1.5 py-0.5 text-left text-[11px] font-medium transition-all duration-200 hover:opacity-80 ${
                      CHIP_COLOR[p.estado] ?? CHIP_COLOR.pendiente
                    }`}
                  >
                    {p.nombre}
                  </button>
                ))}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
