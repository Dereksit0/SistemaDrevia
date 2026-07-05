import { useCallback, useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import toast from 'react-hot-toast'
import { Loader2, Plus } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import Modal from '@/components/ui/Modal'
import ClienteFormModal from '@/components/clientes/ClienteFormModal'
import { proyectoSchema, limpiarProyecto } from '@/schemas/proyecto'
import { TIPO_PROYECTO } from '@/utils/labels'

const EMPTY = {
  cliente_id: '',
  nombre: '',
  descripcion: '',
  tipo: 'pagina_web',
  presupuesto_total: 0,
  fecha_inicio: '',
  fecha_entrega_estimada: '',
}

const INPUT =
  'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none transition-all duration-200 focus:border-primary-800 focus:ring-2 focus:ring-primary-800/20'

export default function ProyectoFormModal({ open, onClose, onSubmit, proyecto }) {
  const [clientes, setClientes] = useState([])
  const [nuevoCliente, setNuevoCliente] = useState(false)

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(proyectoSchema), defaultValues: EMPTY })

  const cargarClientes = useCallback(async () => {
    const { data } = await supabase
      .from('clientes')
      .select('id, nombre, empresa')
      .order('nombre')
    setClientes(data ?? [])
  }, [])

  useEffect(() => {
    if (open) {
      cargarClientes()
      reset(
        proyecto
          ? {
              cliente_id: proyecto.cliente_id ?? '',
              nombre: proyecto.nombre ?? '',
              descripcion: proyecto.descripcion ?? '',
              tipo: proyecto.tipo ?? 'pagina_web',
              presupuesto_total: Number(proyecto.presupuesto_total) || 0,
              fecha_inicio: proyecto.fecha_inicio ?? '',
              fecha_entrega_estimada: proyecto.fecha_entrega_estimada ?? '',
            }
          : EMPTY
      )
    }
  }, [open, proyecto, reset, cargarClientes])

  // Crear cliente inline sin salir del formulario de proyecto
  const crearClienteInline = async (values) => {
    const { data, error } = await supabase.from('clientes').insert(values).select().single()
    if (error) {
      toast.error('No se pudo crear el cliente')
      return false
    }
    toast.success('Cliente creado')
    await cargarClientes()
    setValue('cliente_id', data.id, { shouldValidate: true })
    return true
  }

  const submit = async (values) => {
    const ok = await onSubmit(limpiarProyecto(values))
    if (ok) onClose()
  }

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        title={proyecto ? 'Editar proyecto' : 'Nuevo proyecto'}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSubmit(submit)} className="space-y-4" noValidate>
          <div>
            <label htmlFor="cliente_id" className="mb-1 block text-sm font-medium text-slate-700">
              Cliente *
            </label>
            <div className="flex gap-2">
              <select id="cliente_id" className={INPUT} {...register('cliente_id')}>
                <option value="">Selecciona un cliente…</option>
                {clientes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre}
                    {c.empresa ? ` — ${c.empresa}` : ''}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setNuevoCliente(true)}
                className="flex shrink-0 items-center gap-1 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 transition-all duration-200 hover:bg-slate-50"
                title="Crear cliente nuevo"
              >
                <Plus className="h-4 w-4" />
                Nuevo
              </button>
            </div>
            {errors.cliente_id && (
              <p className="mt-1 text-xs text-danger">{errors.cliente_id.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="p-nombre" className="mb-1 block text-sm font-medium text-slate-700">
              Nombre del proyecto *
            </label>
            <input id="p-nombre" type="text" className={INPUT} {...register('nombre')} />
            {errors.nombre && <p className="mt-1 text-xs text-danger">{errors.nombre.message}</p>}
          </div>

          <div>
            <label htmlFor="p-desc" className="mb-1 block text-sm font-medium text-slate-700">
              Descripción
            </label>
            <textarea id="p-desc" rows={3} className={INPUT} {...register('descripcion')} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="p-tipo" className="mb-1 block text-sm font-medium text-slate-700">
                Tipo
              </label>
              <select id="p-tipo" className={INPUT} {...register('tipo')}>
                {Object.entries(TIPO_PROYECTO).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="p-presupuesto" className="mb-1 block text-sm font-medium text-slate-700">
                Presupuesto total *
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-400">
                  $
                </span>
                <input
                  id="p-presupuesto"
                  type="number"
                  step="0.01"
                  min="0"
                  className={`${INPUT} pl-7`}
                  {...register('presupuesto_total')}
                />
              </div>
              {errors.presupuesto_total && (
                <p className="mt-1 text-xs text-danger">{errors.presupuesto_total.message}</p>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="p-inicio" className="mb-1 block text-sm font-medium text-slate-700">
                Fecha inicio
              </label>
              <input id="p-inicio" type="date" className={INPUT} {...register('fecha_inicio')} />
            </div>
            <div>
              <label htmlFor="p-entrega" className="mb-1 block text-sm font-medium text-slate-700">
                Fecha entrega estimada
              </label>
              <input
                id="p-entrega"
                type="date"
                className={INPUT}
                {...register('fecha_entrega_estimada')}
              />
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
              {proyecto ? 'Guardar cambios' : 'Crear proyecto'}
            </button>
          </div>
        </form>
      </Modal>

      <ClienteFormModal
        open={nuevoCliente}
        onClose={() => setNuevoCliente(false)}
        onSubmit={crearClienteInline}
        cliente={null}
      />
    </>
  )
}
