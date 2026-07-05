import { useCallback, useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { supabase } from '@/lib/supabase'

// Tareas de un proyecto (proyectoId) o de todos (null → vista global)
export function useTareas(proyectoId = null) {
  const [tareas, setTareas] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const refetch = useCallback(
    async ({ silencioso = false } = {}) => {
      if (!silencioso) setLoading(true)
      setError(null)
      let query = supabase
        .from('tareas')
        .select('id, titulo, descripcion, estado, prioridad, proyecto_id, updated_at, proyectos(id, nombre)')
        .order('created_at', { ascending: false })
      if (proyectoId) query = query.eq('proyecto_id', proyectoId)
      const { data, error: err } = await query
      if (err) setError(err.message)
      else setTareas(data.map((t) => ({ ...t, proyecto: t.proyectos })))
      if (!silencioso) setLoading(false)
    },
    [proyectoId]
  )

  useEffect(() => {
    refetch()
  }, [refetch])

  const crear = useCallback(
    async (values) => {
      const { error: err } = await supabase
        .from('tareas')
        .insert(proyectoId ? { proyecto_id: proyectoId, ...values } : values)
      if (err) {
        toast.error('No se pudo crear la tarea')
        return false
      }
      toast.success('Tarea creada')
      await refetch({ silencioso: true })
      return true
    },
    [proyectoId, refetch]
  )

  const actualizar = useCallback(
    async (id, values) => {
      const { error: err } = await supabase.from('tareas').update(values).eq('id', id)
      if (err) {
        toast.error('No se pudo actualizar la tarea')
        return false
      }
      toast.success('Tarea actualizada')
      await refetch({ silencioso: true })
      return true
    },
    [refetch]
  )

  const eliminar = useCallback(
    async (id) => {
      const { error: err } = await supabase.from('tareas').delete().eq('id', id)
      if (err) {
        toast.error('No se pudo eliminar la tarea')
        return false
      }
      toast.success('Tarea eliminada')
      await refetch({ silencioso: true })
      return true
    },
    [refetch]
  )

  // Optimistic UI para drag & drop en el kanban
  const moverEstado = useCallback(async (id, estado) => {
    let anterior
    setTareas((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t
        anterior = t.estado
        return { ...t, estado }
      })
    )
    const { error: err } = await supabase.from('tareas').update({ estado }).eq('id', id)
    if (err) {
      setTareas((prev) => prev.map((t) => (t.id === id ? { ...t, estado: anterior } : t)))
      toast.error('No se pudo mover la tarea')
    }
  }, [])

  return { tareas, loading, error, refetch, crear, actualizar, eliminar, moverEstado }
}
