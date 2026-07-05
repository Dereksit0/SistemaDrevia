import { useCallback, useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { supabase } from '@/lib/supabase'

// Lista de clientes con conteo de proyectos + operaciones CRUD
export function useClientes() {
  const [clientes, setClientes] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const refetch = useCallback(async () => {
    setLoading(true)
    setError(null)
    const { data, error: err } = await supabase
      .from('clientes')
      .select('id, nombre, email, telefono, empresa, direccion, notas, estado, proyectos(count)')
      .order('created_at', { ascending: false })
    if (err) {
      setError(err.message)
    } else {
      setClientes(
        data.map((c) => ({ ...c, total_proyectos: c.proyectos?.[0]?.count ?? 0 }))
      )
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    refetch()
  }, [refetch])

  const crear = useCallback(
    async (values) => {
      const { error: err } = await supabase.from('clientes').insert(values)
      if (err) {
        toast.error('No se pudo crear el cliente')
        return false
      }
      toast.success('Cliente creado')
      await refetch()
      return true
    },
    [refetch]
  )

  const actualizar = useCallback(
    async (id, values) => {
      const { error: err } = await supabase.from('clientes').update(values).eq('id', id)
      if (err) {
        toast.error('No se pudo actualizar el cliente')
        return false
      }
      toast.success('Cliente actualizado')
      await refetch()
      return true
    },
    [refetch]
  )

  const eliminar = useCallback(
    async (id) => {
      const { error: err } = await supabase.from('clientes').delete().eq('id', id)
      if (err) {
        toast.error('No se pudo eliminar el cliente')
        return false
      }
      toast.success('Cliente eliminado')
      await refetch()
      return true
    },
    [refetch]
  )

  return { clientes, loading, error, refetch, crear, actualizar, eliminar }
}

// Perfil detallado: cliente + sus proyectos (con pagos) + historial de cobros
export function useCliente(id) {
  const [cliente, setCliente] = useState(null)
  const [proyectos, setProyectos] = useState([])
  const [historial, setHistorial] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const refetch = useCallback(async () => {
    setLoading(true)
    setError(null)
    const [cli, proys, hist] = await Promise.all([
      supabase.from('clientes').select('*').eq('id', id).single(),
      supabase
        .from('proyectos')
        .select(
          'id, nombre, tipo, estado, avance, presupuesto_total, fecha_entrega_estimada, pagos(monto_total, monto_cobrado, monto_pendiente, proxima_fecha_cobro, estado)'
        )
        .eq('cliente_id', id)
        .order('created_at', { ascending: false }),
      supabase
        .from('historial_pagos')
        .select('id, monto, fecha_pago, tipo, metodo, notas, proyectos!inner(id, nombre, cliente_id)')
        .eq('proyectos.cliente_id', id)
        .order('fecha_pago', { ascending: false }),
    ])

    const err = cli.error || proys.error || hist.error
    if (err) {
      setError(err.message)
    } else {
      setCliente(cli.data)
      // pagos es relación 1-a-1 (proyecto_id unique): normalizar por si llega como array
      setProyectos(
        proys.data.map((p) => ({
          ...p,
          pago: Array.isArray(p.pagos) ? p.pagos[0] : p.pagos,
        }))
      )
      setHistorial(hist.data)
    }
    setLoading(false)
  }, [id])

  useEffect(() => {
    refetch()
  }, [refetch])

  const actualizar = useCallback(
    async (values) => {
      const { error: err } = await supabase.from('clientes').update(values).eq('id', id)
      if (err) {
        toast.error('No se pudo actualizar el cliente')
        return false
      }
      toast.success('Cliente actualizado')
      await refetch()
      return true
    },
    [id, refetch]
  )

  return { cliente, proyectos, historial, loading, error, refetch, actualizar }
}
