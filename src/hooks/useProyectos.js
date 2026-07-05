import { useCallback, useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { supabase } from '@/lib/supabase'

const LIST_SELECT =
  'id, nombre, descripcion, tipo, estado, avance, presupuesto_total, fecha_inicio, fecha_entrega_estimada, cliente_id, created_at, clientes(id, nombre, empresa), pagos(id, monto_total, monto_cobrado, monto_pendiente, proxima_fecha_cobro, estado)'

// pagos es relación 1-a-1 (proyecto_id unique): normalizar por si llega como array
function normalizar(p) {
  return {
    ...p,
    cliente: p.clientes,
    pago: Array.isArray(p.pagos) ? p.pagos[0] : p.pagos,
  }
}

export function useProyectos() {
  const [proyectos, setProyectos] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const refetch = useCallback(async ({ silencioso = false } = {}) => {
    if (!silencioso) setLoading(true)
    setError(null)
    const { data, error: err } = await supabase
      .from('proyectos')
      .select(LIST_SELECT)
      .order('created_at', { ascending: false })
    if (err) setError(err.message)
    else setProyectos(data.map(normalizar))
    if (!silencioso) setLoading(false)
  }, [])

  useEffect(() => {
    refetch()
  }, [refetch])

  const crear = useCallback(
    async (values) => {
      const { data, error: err } = await supabase
        .from('proyectos')
        .insert(values)
        .select()
        .single()
      if (err) {
        toast.error('No se pudo crear el proyecto')
        return false
      }
      toast.success('Proyecto creado (registro de pago generado automáticamente)')
      await refetch({ silencioso: true })
      return data
    },
    [refetch]
  )

  const actualizar = useCallback(
    async (id, values) => {
      const { error: err } = await supabase.from('proyectos').update(values).eq('id', id)
      if (err) {
        toast.error('No se pudo actualizar el proyecto')
        return false
      }
      toast.success('Proyecto actualizado')
      await refetch({ silencioso: true })
      return true
    },
    [refetch]
  )

  const eliminar = useCallback(
    async (id) => {
      const { error: err } = await supabase.from('proyectos').delete().eq('id', id)
      if (err) {
        toast.error('No se pudo eliminar el proyecto')
        return false
      }
      toast.success('Proyecto eliminado')
      await refetch({ silencioso: true })
      return true
    },
    [refetch]
  )

  // Optimistic UI para el Kanban: actualiza la UI al instante y revierte si falla
  const moverEstado = useCallback(async (id, estado) => {
    let anterior
    setProyectos((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p
        anterior = p.estado
        return { ...p, estado }
      })
    )
    const { error: err } = await supabase.from('proyectos').update({ estado }).eq('id', id)
    if (err) {
      setProyectos((prev) => prev.map((p) => (p.id === id ? { ...p, estado: anterior } : p)))
      toast.error('No se pudo mover el proyecto')
    }
  }, [])

  return { proyectos, loading, error, refetch, crear, actualizar, eliminar, moverEstado }
}

// Detalle de un proyecto: proyecto + cliente + resumen de pago
export function useProyecto(id) {
  const [proyecto, setProyecto] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const refetch = useCallback(
    async ({ silencioso = false } = {}) => {
      if (!silencioso) setLoading(true)
      setError(null)
      const { data, error: err } = await supabase
        .from('proyectos')
        .select(LIST_SELECT)
        .eq('id', id)
        .single()
      if (err) setError(err.message)
      else setProyecto(normalizar(data))
      if (!silencioso) setLoading(false)
    },
    [id]
  )

  useEffect(() => {
    refetch()
  }, [refetch])

  const actualizar = useCallback(
    async (values, { silencioso = false } = {}) => {
      const { error: err } = await supabase.from('proyectos').update(values).eq('id', id)
      if (err) {
        toast.error('No se pudo actualizar el proyecto')
        return false
      }
      if (!silencioso) toast.success('Proyecto actualizado')
      await refetch({ silencioso: true })
      return true
    },
    [id, refetch]
  )

  const eliminar = useCallback(async () => {
    const { error: err } = await supabase.from('proyectos').delete().eq('id', id)
    if (err) {
      toast.error('No se pudo eliminar el proyecto')
      return false
    }
    toast.success('Proyecto eliminado')
    return true
  }, [id])

  return { proyecto, loading, error, refetch, actualizar, eliminar }
}
