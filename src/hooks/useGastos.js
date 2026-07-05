import { useCallback, useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { supabase } from '@/lib/supabase'

// Gastos de un proyecto (proyectoId) o globales (null)
export function useGastos(proyectoId = null) {
  const [gastos, setGastos] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const refetch = useCallback(
    async ({ silencioso = false } = {}) => {
      if (!silencioso) setLoading(true)
      setError(null)
      let query = supabase
        .from('gastos')
        .select('id, descripcion, monto, fecha, categoria, proyecto_id, proyectos(id, nombre, clientes(nombre))')
        .order('fecha', { ascending: false })
      if (proyectoId) query = query.eq('proyecto_id', proyectoId)
      const { data, error: err } = await query
      if (err) setError(err.message)
      else setGastos(data.map((g) => ({ ...g, proyecto: g.proyectos })))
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
        .from('gastos')
        .insert(proyectoId ? { proyecto_id: proyectoId, ...values } : values)
      if (err) {
        toast.error('No se pudo registrar el gasto')
        return false
      }
      toast.success('Gasto registrado')
      await refetch({ silencioso: true })
      return true
    },
    [proyectoId, refetch]
  )

  const eliminar = useCallback(
    async (id) => {
      const { error: err } = await supabase.from('gastos').delete().eq('id', id)
      if (err) {
        toast.error('No se pudo eliminar el gasto')
        return false
      }
      toast.success('Gasto eliminado')
      await refetch({ silencioso: true })
      return true
    },
    [refetch]
  )

  return { gastos, loading, error, refetch, crear, eliminar }
}
