import { z } from 'zod'

export const clienteSchema = z.object({
  nombre: z.string().trim().min(1, 'El nombre es obligatorio'),
  email: z.string().trim().email('Formato de email inválido').or(z.literal('')),
  telefono: z.string().trim(),
  empresa: z.string().trim(),
  direccion: z.string().trim(),
  notas: z.string().trim(),
  estado: z.enum(['activo', 'inactivo']),
})
