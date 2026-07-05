// Etiquetas y variantes de color centralizadas para badges y selects.

export const TIPO_PROYECTO = {
  landing: 'Landing',
  ecommerce: 'E-commerce',
  sistema: 'Sistema',
  seo: 'SEO',
  pagina_web: 'Página web',
  otro: 'Otro',
}

export const ESTADO_PROYECTO = {
  pendiente: { label: 'Pendiente', variant: 'slate' },
  en_progreso: { label: 'En progreso', variant: 'blue' },
  completado: { label: 'Completado', variant: 'green' },
  pausado: { label: 'Pausado', variant: 'amber' },
}

export const ESTADO_PAGO = {
  pendiente: { label: 'Pendiente', variant: 'red' },
  parcial: { label: 'Parcial', variant: 'amber' },
  pagado: { label: 'Pagado', variant: 'green' },
}

export const TIPO_PAGO = {
  anticipo: 'Anticipo',
  cuota: 'Cuota',
  final: 'Final',
}

export const ESTADO_TAREA = {
  pendiente: { label: 'Pendiente', variant: 'slate' },
  en_progreso: { label: 'En progreso', variant: 'blue' },
  bloqueada: { label: 'Bloqueada', variant: 'red' },
  completada: { label: 'Completada', variant: 'green' },
}

export const PRIORIDAD_TAREA = {
  baja: { label: 'Baja', variant: 'slate' },
  normal: { label: 'Normal', variant: 'blue' },
  alta: { label: 'Alta', variant: 'amber' },
  critica: { label: 'Crítica', variant: 'red' },
}

export const CATEGORIA_GASTO = {
  software: 'Software',
  hosting: 'Hosting',
  terceros: 'Terceros',
  marketing: 'Marketing',
  otro: 'Otro',
}
