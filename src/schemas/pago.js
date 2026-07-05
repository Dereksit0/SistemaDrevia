import { z } from 'zod'

export const registrarPagoSchema = z.object({
  monto: z.coerce.number({ error: 'Debe ser un número' }).positive('El monto debe ser mayor a 0'),
  fecha_pago: z.string().min(1, 'La fecha es obligatoria'),
  tipo: z.enum(['anticipo', 'cuota', 'final']),
  metodo: z.string().trim(),
  notas: z.string().trim(),
})
