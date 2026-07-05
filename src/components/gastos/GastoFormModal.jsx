import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2 } from 'lucide-react'
import Modal from '@/components/ui/Modal'
import { supabase } from '@/lib/supabase'
import { gastoSchema, gastoGlobalSchema } from '@/schemas/gasto'
import { CATEGORIA_GASTO } from '@/utils/labels'

const INPUT =
  'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none transition-all duration-200 focus:border-primary-800 focus:ring-2 focus:ring-primary-800/20'

function hoy() {
  return new Date().toISOString().slice(0, 10)
}

// conProyecto=true (vista global): además pide elegir el proyecto.
export default function GastoFormModal({ open, onClose, onSubmit, conProyecto = false }) {
  const [proyectos, setProyectos] = useState([])

  const EMPTY = conProyecto
    ? { proyecto_id: '', descripcion: '', monto: '', fecha: hoy(), categoria: 'otro' }
    : { descripcion: '', monto: '', fecha: hoy(), categoria: 'otro' }

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(conProyecto ? gastoGlobalSchema : gastoSchema),
    defaultValues: EMPTY,
  })

  useEffect(() => {
    if (open) {
      reset(EMPTY)
      if (conProyecto) {
        supabase
          .from('proyectos')
          .select('id, nombre, clientes(nombre)')
          .order('nombre')
          .then(({ data }) => setProyectos(data ?? []))
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, conProyecto, reset])

  const submit = async (values) => {
    const ok = await onSubmit(values)
    if (ok) onClose()
  }

  return (
    <Modal open={open} onClose={onClose} title="Agregar gasto">
      <form onSubmit={handleSubmit(submit)} className="space-y-4" noValidate>
        {conProyecto && (
          <div>
            <label htmlFor="g-proyecto" className="mb-1 block text-sm font-medium text-slate-700">
              Proyecto *
            </label>
            <select id="g-proyecto" className={INPUT} {...register('proyecto_id')}>
              <option value="">Selecciona un proyecto…</option>
              {proyectos.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nombre}
                  {p.clientes?.nombre ? ` — ${p.clientes.nombre}` : ''}
                </option>
              ))}
            </select>
            {errors.proyecto_id && (
              <p className="mt-1 text-xs text-danger">{errors.proyecto_id.message}</p>
            )}
          </div>
        )}

        <div>
          <label htmlFor="g-desc" className="mb-1 block text-sm font-medium text-slate-700">
            Descripción *
          </label>
          <input id="g-desc" type="text" className={INPUT} {...register('descripcion')} />
          {errors.descripcion && (
            <p className="mt-1 text-xs text-danger">{errors.descripcion.message}</p>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="g-monto" className="mb-1 block text-sm font-medium text-slate-700">
              Monto *
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-400">
                $
              </span>
              <input
                id="g-monto"
                type="number"
                step="0.01"
                min="0"
                className={`${INPUT} pl-7`}
                {...register('monto')}
              />
            </div>
            {errors.monto && <p className="mt-1 text-xs text-danger">{errors.monto.message}</p>}
          </div>
          <div>
            <label htmlFor="g-fecha" className="mb-1 block text-sm font-medium text-slate-700">
              Fecha *
            </label>
            <input id="g-fecha" type="date" className={INPUT} {...register('fecha')} />
            {errors.fecha && <p className="mt-1 text-xs text-danger">{errors.fecha.message}</p>}
          </div>
          <div>
            <label htmlFor="g-cat" className="mb-1 block text-sm font-medium text-slate-700">
              Categoría
            </label>
            <select id="g-cat" className={INPUT} {...register('categoria')}>
              {Object.entries(CATEGORIA_GASTO).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition-all duration-200 hover:bg-slate-50 disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="flex items-center gap-2 rounded-lg bg-primary-800 px-4 py-2 text-sm font-medium text-white transition-all duration-200 hover:bg-primary-700 disabled:opacity-60"
          >
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
            Guardar gasto
          </button>
        </div>
      </form>
    </Modal>
  )
}
