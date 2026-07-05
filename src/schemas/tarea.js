import { z } from 'zod'

export const tareaSchema = z.object({
  titulo: z.string().trim().min(1, 'El título es obligatorio'),
  descripcion: z.string().trim(),
  estado: z.enum(['pendiente', 'en_progreso', 'bloqueada', 'completada']),
  prioridad: z.enum(['baja', 'normal', 'alta', 'critica']),
})
