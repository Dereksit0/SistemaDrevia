import { useCallback, useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { supabase } from '@/lib/supabase'
import { daysUntil } from '@/utils/format'

// Registra un cobro: el trigger de SQL actualiza monto_cobrado y estado en pagos.
export async function registrarPago(pago, values) {
  const { error } = await supabase.from('historial_pagos').insert({
    pago_id: pago.id,
    proyecto_id: pago.proyecto_id,
    ...values,
  })
  if (error) {
    toast.error('No se pudo registrar el pago')
    return false
  }
  toast.success('Pago registrado')
  return true
}

// Vista global de pagos: un registro por proyecto, ordenado por urgencia
export function usePagos() {
  const [pagos, setPagos] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const refetch = useCallback(async ({ silencioso = false } = {}) => {
    if (!silencioso) setLoading(true)
    setError(null)
    const { data, error: err } = await supabase
      .from('pagos')
      .select(
        'id, proyecto_id, monto_total, monto_cobrado, monto_pendiente, proxima_fecha_cobro, estado, proyectos(id, nombre, estado, clientes(id, nombre))'
      )
    if (err) {
      setError(err.message)
    } else {
      const enriquecidos = data.map((p) => ({
        ...p,
        proyecto: p.proyectos,
        cliente: p.proyectos?.clientes,
        dias: p.proxima_fecha_cobro ? daysUntil(p.proxima_fecha_cobro) : null,
      }))
      // Orden por urgencia: vencidos primero, luego próximos, sin fecha después, pagados al final
      enriquecidos.sort((a, b) => {
        const pagadoA = a.estado === 'pagado' ? 1 : 0
        const pagadoB = b.estado === 'pagado' ? 1 : 0
        if (pagadoA !== pagadoB) return pagadoA - pagadoB
        if (a.dias === null && b.dias === null) return 0
        if (a.dias === null) return 1
        if (b.dias === null) return -1
        return a.dias - b.dias
      })
      setPagos(enriquecidos)
    }
    if (!silencioso) setLoading(false)
  }, [])

  useEffect(() => {
    refetch()
  }, [refetch])

  const registrar = useCallback(
    async (pago, values) => {
      const ok = await registrarPago(pago, values)
      if (ok) await refetch({ silencioso: true })
      return ok
    },
    [refetch]
  )

  const actualizarFechaCobro = useCallback(
    async (pagoId, fecha) => {
      const { error: err } = await supabase
        .from('pagos')
        .update({ proxima_fecha_cobro: fecha || null })
        .eq('id', pagoId)
      if (err) {
        toast.error('No se pudo actualizar la fecha de cobro')
        return false
      }
      toast.success('Fecha de cobro actualizada')
      await refetch({ silencioso: true })
      return true
    },
    [refetch]
  )

  return { pagos, loading, error, refetch, registrar, actualizarFechaCobro }
}

// Pagos de UN proyecto: resumen + historial completo (para la tab Pagos del detalle)
export function usePagosProyecto(proyectoId) {
  const [pago, setPago] = useState(null)
  const [historial, setHistorial] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const refetch = useCallback(
    async ({ silencioso = false } = {}) => {
      if (!silencioso) setLoading(true)
      setError(null)
      const [pagoRes, histRes] = await Promise.all([
        supabase.from('pagos').select('*').eq('proyecto_id', proyectoId).single(),
        supabase
          .from('historial_pagos')
          .select('id, monto, fecha_pago, tipo, metodo, notas, created_at')
          .eq('proyecto_id', proyectoId)
          .order('fecha_pago', { ascending: false }),
      ])
      const err = pagoRes.error || histRes.error
      if (err) {
        setError(err.message)
      } else {
        setPago(pagoRes.data)
        setHistorial(histRes.data)
      }
      if (!silencioso) setLoading(false)
    },
    [proyectoId]
  )

  useEffect(() => {
    refetch()
  }, [refetch])

  const registrar = useCallback(
    async (values) => {
      if (!pago) return false
      const ok = await registrarPago(pago, values)
      if (ok) await refetch({ silencioso: true })
      return ok
    },
    [pago, refetch]
  )

  const eliminarCobro = useCallback(
    async (id) => {
      const { error: err } = await supabase.from('historial_pagos').delete().eq('id', id)
      if (err) {
        toast.error('No se pudo eliminar el cobro')
        return false
      }
      toast.success('Cobro eliminado (montos recalculados)')
      await refetch({ silencioso: true })
      return true
    },
    [refetch]
  )

  const actualizarFechaCobro = useCallback(
    async (fecha) => {
      if (!pago) return false
      const { error: err } = await supabase
        .from('pagos')
        .update({ proxima_fecha_cobro: fecha || null })
        .eq('id', pago.id)
      if (err) {
        toast.error('No se pudo actualizar la fecha')
        return false
      }
      toast.success('Próxima fecha de cobro guardada')
      await refetch({ silencioso: true })
      return true
    },
    [pago, refetch]
  )

  return { pago, historial, loading, error, refetch, registrar, eliminarCobro, actualizarFechaCobro }
}
