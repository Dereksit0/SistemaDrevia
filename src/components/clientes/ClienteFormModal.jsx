import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2 } from 'lucide-react'
import Modal from '@/components/ui/Modal'
import { clienteSchema } from '@/schemas/cliente'

const EMPTY = {
  nombre: '',
  email: '',
  telefono: '',
  empresa: '',
  direccion: '',
  notas: '',
  estado: 'activo',
}

const INPUT =
  'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none transition-all duration-200 focus:border-primary-800 focus:ring-2 focus:ring-primary-800/20'

// Modal de crear/editar cliente. Si `cliente` viene, es edición.
export default function ClienteFormModal({ open, onClose, onSubmit, cliente }) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(clienteSchema), defaultValues: EMPTY })

  useEffect(() => {
    if (open) {
      reset(
        cliente
          ? {
              nombre: cliente.nombre ?? '',
              email: cliente.email ?? '',
              telefono: cliente.telefono ?? '',
              empresa: cliente.empresa ?? '',
              direccion: cliente.direccion ?? '',
              notas: cliente.notas ?? '',
              estado: cliente.estado ?? 'activo',
            }
          : EMPTY
      )
    }
  }, [open, cliente, reset])

  const submit = async (values) => {
    const ok = await onSubmit(values)
    if (ok) onClose()
  }

  return (
    <Modal open={open} onClose={onClose} title={cliente ? 'Editar cliente' : 'Nuevo cliente'}>
      <form onSubmit={handleSubmit(submit)} className="space-y-4" noValidate>
        <div>
          <label htmlFor="nombre" className="mb-1 block text-sm font-medium text-slate-700">
            Nombre *
          </label>
          <input id="nombre" type="text" className={INPUT} {...register('nombre')} />
          {errors.nombre && <p className="mt-1 text-xs text-danger">{errors.nombre.message}</p>}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="email" className="mb-1 block text-sm font-medium text-slate-700">
              Email
            </label>
            <input id="email" type="email" className={INPUT} {...register('email')} />
            {errors.email && <p className="mt-1 text-xs text-danger">{errors.email.message}</p>}
          </div>
          <div>
            <label htmlFor="telefono" className="mb-1 block text-sm font-medium text-slate-700">
              Teléfono
            </label>
            <input id="telefono" type="tel" className={INPUT} {...register('telefono')} />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="empresa" className="mb-1 block text-sm font-medium text-slate-700">
              Empresa
            </label>
            <input id="empresa" type="text" className={INPUT} {...register('empresa')} />
          </div>
          <div>
            <label htmlFor="estado" className="mb-1 block text-sm font-medium text-slate-700">
              Estado
            </label>
            <select id="estado" className={INPUT} {...register('estado')}>
              <option value="activo">Activo</option>
              <option value="inactivo">Inactivo</option>
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="direccion" className="mb-1 block text-sm font-medium text-slate-700">
            Dirección
          </label>
          <input id="direccion" type="text" className={INPUT} {...register('direccion')} />
        </div>

        <div>
          <label htmlFor="notas" className="mb-1 block text-sm font-medium text-slate-700">
            Notas
          </label>
          <textarea id="notas" rows={3} className={INPUT} {...register('notas')} />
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
            {cliente ? 'Guardar cambios' : 'Crear cliente'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
