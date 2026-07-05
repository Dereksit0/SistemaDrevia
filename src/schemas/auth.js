import { z } from 'zod'

export const loginSchema = z.object({
  usuario: z.string().min(1, 'Escribe tu usuario'),
  password: z.string().min(6, 'La contraseña debe tener al menos 6 caracteres'),
})
