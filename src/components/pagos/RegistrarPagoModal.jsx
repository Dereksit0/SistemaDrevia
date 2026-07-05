import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2 } from 'lucide-react'
import Modal from '@/components/ui/Modal'
import { registrarPagoSchema } from '@/schemas/pago'
import { formatCurrency } from '@/utils/format'
import { TIPO_PAGO } from '@/utils/labels'

const INPUT =
  'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none transition-all duration-200 focus:border-primary-800 focus:ring-2 focus:ring-primary-800/20'

function hoy() {
  return new Date().toISOString().slice(0, 10)
}

// pago: registro de la tabla pagos (para mostrar cuánto queda pendiente)
export default function RegistrarPagoModal({ open, onClose, onSubmit, pago, titulo }) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registrarPagoSchema),
    defaultValues: { monto: '', fecha_pago: hoy(), tipo: 'cuota', metodo: '', notas: '' },
  })

  useEffect(() => {
    if (open) reset({ monto: '', fecha_pago: hoy(), tipo: 'cuota', metodo: '', notas: '' })
  }, [open, reset])

  const submit = async (values) => {
    const ok = await onSubmit(values)
    if (ok) onClose()
  }

  return (
    <Modal open={open} onClose={onClose} title={titulo ?? 'Registrar pago'}>
      {pago && (
        <div className="mb-4 flex items-center justify-between rounded-lg bg-slate-50 px-4 py-3 text-sm">
          <span className="text-slate-600">Pendiente por cobrar</span>
          <span className="font-semibold text-warning">{formatCurrency(pago.monto_pendiente)}</span>
        </div>
      )}

      <form onSubmit={handleSubmit(submit)} className="space-y-4" noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="pg-monto" className="mb-1 block text-sm font-medium text-slate-700">
              Monto *
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-400">
                $
              </span>
              <input
                id="pg-monto"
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
            <label htmlFor="pg-fecha" className="mb-1 block text-sm font-medium text-slate-700">
              Fecha *
            </label>
            <input id="pg-fecha" type="date" className={INPUT} {...register('fecha_pago')} />
            {errors.fecha_pago && (
              <p className="mt-1 text-xs text-danger">{errors.fecha_pago.message}</p>
            )}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="pg-tipo" className="mb-1 block text-sm font-medium text-slate-700">
              Tipo
            </label>
            <select id="pg-tipo" className={INPUT} {...register('tipo')}>
              {Object.entries(TIPO_PAGO).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="pg-metodo" className="mb-1 block text-sm font-medium text-slate-700">
              Método
            </label>
            <input
              id="pg-metodo"
              type="text"
              placeholder="Transferencia, efectivo…"
              className={INPUT}
              {...register('metodo')}
            />
          </div>
        </div>

        <div>
          <label htmlFor="pg-notas" className="mb-1 block text-sm font-medium text-slate-700">
            Notas
          </label>
          <textarea id="pg-notas" rows={2} className={INPUT} {...register('notas')} />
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
            className="flex items-center gap-2 rounded-lg bg-success px-4 py-2 text-sm font-medium text-white transition-all duration-200 hover:bg-emerald-600 disabled:opacity-60"
          >
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
            Registrar pago
          </button>
        </div>
      </form>
    </Modal>
  )
}
