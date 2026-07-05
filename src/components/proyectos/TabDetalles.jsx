import { useState } from 'react'
import { CalendarDays, CalendarCheck, Tag, Wallet } from 'lucide-react'
import { formatCurrency, formatDate } from '@/utils/format'
import { ESTADO_PROYECTO, TIPO_PROYECTO } from '@/utils/labels'

const SELECT =
  'rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none transition-all duration-200 focus:border-primary-800 focus:ring-2 focus:ring-primary-800/20'

function InfoItem({ icon: Icon, label, children }) {
  return (
    <div className="flex items-start gap-3">
      <div className="rounded-lg bg-slate-100 p-2">
        <Icon className="h-4 w-4 text-slate-500" />
      </div>
      <div>
        <p className="text-xs font-medium uppercase tracking-wide text-slate-400">{label}</p>
        <p className="text-sm font-medium text-slate-800">{children}</p>
      </div>
    </div>
  )
}

// Edición inline de estado y avance; el resto se edita con el botón "Editar" del header.
export default function TabDetalles({ proyecto, actualizar }) {
  const [avance, setAvance] = useState(proyecto.avance)

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-4 rounded-lg border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
          <h3 className="text-sm font-semibold text-primary-800">Descripción</h3>
          <p className="whitespace-pre-wrap text-sm text-slate-600">
            {proyecto.descripcion || 'Sin descripción.'}
          </p>
          <div className="grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2">
            <InfoItem icon={Tag} label="Tipo">
              {TIPO_PROYECTO[proyecto.tipo] ?? proyecto.tipo}
            </InfoItem>
            <InfoItem icon={Wallet} label="Presupuesto total">
              {formatCurrency(proyecto.presupuesto_total)}
            </InfoItem>
            <InfoItem icon={CalendarDays} label="Fecha inicio">
              {formatDate(proyecto.fecha_inicio)}
            </InfoItem>
            <InfoItem icon={CalendarCheck} label="Entrega estimada">
              {formatDate(proyecto.fecha_entrega_estimada)}
            </InfoItem>
          </div>
        </div>

        <div className="space-y-5 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <div>
            <label htmlFor="d-estado" className="mb-1 block text-sm font-semibold text-primary-800">
              Estado
            </label>
            <select
              id="d-estado"
              value={proyecto.estado}
              onChange={(e) => actualizar({ estado: e.target.value })}
              className={`${SELECT} w-full`}
            >
              {Object.entries(ESTADO_PROYECTO).map(([value, { label }]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label htmlFor="d-avance" className="text-sm font-semibold text-primary-800">
                Avance
              </label>
              <span className="text-sm font-bold text-primary-800">{avance}%</span>
            </div>
            <input
              id="d-avance"
              type="range"
              min="0"
              max="100"
              step="5"
              value={avance}
              onChange={(e) => setAvance(Number(e.target.value))}
              onMouseUp={() => actualizar({ avance }, { silencioso: true })}
              onTouchEnd={() => actualizar({ avance }, { silencioso: true })}
              className="w-full accent-primary-800"
            />
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-primary-800 transition-all duration-200"
                style={{ width: `${avance}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
