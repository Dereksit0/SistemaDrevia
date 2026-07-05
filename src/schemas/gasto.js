import { z } from 'zod'

export const gastoSchema = z.object({
  descripcion: z.string().trim().min(1, 'La descripción es obligatoria'),
  monto: z.coerce.number({ error: 'Debe ser un número' }).positive('El monto debe ser mayor a 0'),
  fecha: z.string().min(1, 'La fecha es obligatoria'),
  categoria: z.enum(['software', 'hosting', 'terceros', 'marketing', 'otro']),
})

// Variante para la vista global, donde hay que elegir proyecto
export const gastoGlobalSchema = gastoSchema.extend({
  proyecto_id: z.string().min(1, 'Selecciona un proyecto'),
})
