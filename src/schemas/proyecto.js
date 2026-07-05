import { z } from 'zod'

export const proyectoSchema = z.object({
  cliente_id: z.string().min(1, 'Selecciona un cliente'),
  nombre: z.string().trim().min(1, 'El nombre es obligatorio'),
  descripcion: z.string().trim(),
  tipo: z.enum(['landing', 'ecommerce', 'sistema', 'seo', 'pagina_web', 'otro']),
  presupuesto_total: z.coerce
    .number({ error: 'Debe ser un número' })
    .min(0, 'No puede ser negativo'),
  fecha_inicio: z.string(),
  fecha_entrega_estimada: z.string(),
})

// Convierte strings vacíos de fechas a null para la BD
export function limpiarProyecto(values) {
  return {
    ...values,
    fecha_inicio: values.fecha_inicio || null,
    fecha_entrega_estimada: values.fecha_entrega_estimada || null,
  }
}
