import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2 } from 'lucide-react'
import Modal from '@/components/ui/Modal'
import { tareaSchema } from '@/schemas/tarea'
import { ESTADO_TAREA, PRIORIDAD_TAREA } from '@/utils/labels'

const EMPTY = { titulo: '', descripcion: '', estado: 'pendiente', prioridad: 'normal' }

const INPUT =
  'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none transition-all duration-200 focus:border-primary-800 focus:ring-2 focus:ring-primary-800/20'

export default function TareaFormModal({ open, onClose, onSubmit, tarea }) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(tareaSchema), defaultValues: EMPTY })

  useEffect(() => {
    if (open) {
      reset(
        tarea
          ? {
              titulo: tarea.titulo ?? '',
              descripcion: tarea.descripcion ?? '',
              estado: tarea.estado ?? 'pendiente',
              prioridad: tarea.prioridad ?? 'normal',
            }
          : EMPTY
      )
    }
  }, [open, tarea, reset])

  const submit = async (values) => {
    const ok = await onSubmit(values)
    if (ok) onClose()
  }

  return (
    <Modal open={open} onClose={onClose} title={tarea ? 'Editar tarea' : 'Nueva tarea'}>
      <form onSubmit={handleSubmit(submit)} className="space-y-4" noValidate>
        <div>
          <label htmlFor="t-titulo" className="mb-1 block text-sm font-medium text-slate-700">
            Título *
          </label>
          <input id="t-titulo" type="text" className={INPUT} {...register('titulo')} />
          {errors.titulo && <p className="mt-1 text-xs text-danger">{errors.titulo.message}</p>}
        </div>

        <div>
          <label htmlFor="t-desc" className="mb-1 block text-sm font-medium text-slate-700">
            Descripción
          </label>
          <textarea id="t-desc" rows={3} className={INPUT} {...register('descripcion')} />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="t-estado" className="mb-1 block text-sm font-medium text-slate-700">
              Estado
            </label>
            <select id="t-estado" className={INPUT} {...register('estado')}>
              {Object.entries(ESTADO_TAREA).map(([value, { label }]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="t-prioridad" className="mb-1 block text-sm font-medium text-slate-700">
              Prioridad
            </label>
            <select id="t-prioridad" className={INPUT} {...register('prioridad')}>
              {Object.entries(PRIORIDAD_TAREA).map(([value, { label }]) => (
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
            {tarea ? 'Guardar cambios' : 'Crear tarea'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
