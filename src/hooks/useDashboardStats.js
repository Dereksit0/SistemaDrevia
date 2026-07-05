import { useCallback, useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { daysUntil } from '@/utils/format'

function inicioDeMes(offset = 0) {
  const d = new Date()
  d.setMonth(d.getMonth() + offset, 1)
  return d.toISOString().slice(0, 10)
}

function esDelMes(fecha, offset = 0) {
  if (!fecha) return false
  const d = new Date()
  d.setMonth(d.getMonth() + offset)
  const [y, m] = fecha.slice(0, 10).split('-').map(Number)
  return y === d.getFullYear() && m === d.getMonth() + 1
}

const VACIO = {
  proyectos: { total: 0, enProgreso: 0, pendientes: 0, porEstado: [] },
  cobradoMes: 0,
  cobradoMesAnterior: 0,
  variacion: null,
  totalPendiente: 0,
  totalCobrado: 0,
  gastosMes: 0,
  gananciaNeta: 0,
  pagosUrgentes: [],
  ultimasTareas: [],
  ultimosPagos: [],
}

export function useDashboardStats() {
  const [stats, setStats] = useState(VACIO)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const refetch = useCallback(async ({ silencioso = false } = {}) => {
    if (!silencioso) setLoading(true)
    setError(null)

    const [proyectosRes, pagosRes, historialRes, gastosRes, tareasRes, cobrosRes] =
      await Promise.all([
        supabase.from('proyectos').select('id, estado'),
        supabase
          .from('pagos')
          .select(
            'id, proyecto_id, monto_total, monto_cobrado, monto_pendiente, proxima_fecha_cobro, estado, proyectos(id, nombre, clientes(id, nombre))'
          ),
        // Mes actual + anterior para la comparativa
        supabase.from('historial_pagos').select('monto, fecha_pago').gte('fecha_pago', inicioDeMes(-1)),
        supabase.from('gastos').select('monto, fecha').gte('fecha', inicioDeMes(0)),
        supabase
          .from('tareas')
          .select('id, titulo, estado, prioridad, updated_at, proyecto_id, proyectos(nombre)')
          .order('updated_at', { ascending: false })
          .limit(5),
        supabase
          .from('historial_pagos')
          .select('id, monto, fecha_pago, tipo, created_at, proyecto_id, proyectos(nombre, clientes(nombre))')
          .order('created_at', { ascending: false })
          .limit(5),
      ])

    const err =
      proyectosRes.error ||
      pagosRes.error ||
      historialRes.error ||
      gastosRes.error ||
      tareasRes.error ||
      cobrosRes.error
    if (err) {
      setError(err.message)
      if (!silencioso) setLoading(false)
      return
    }

    const proyectos = proyectosRes.data
    const porEstado = [
      { estado: 'Pendiente', cantidad: proyectos.filter((p) => p.estado === 'pendiente').length },
      { estado: 'En progreso', cantidad: proyectos.filter((p) => p.estado === 'en_progreso').length },
      { estado: 'Completado', cantidad: proyectos.filter((p) => p.estado === 'completado').length },
      { estado: 'Pausado', cantidad: proyectos.filter((p) => p.estado === 'pausado').length },
    ]
    const enProgreso = porEstado[1].cantidad
    const pendientes = porEstado[0].cantidad

    const cobradoMes = historialRes.data
      .filter((h) => esDelMes(h.fecha_pago, 0))
      .reduce((s, h) => s + Number(h.monto), 0)
    const cobradoMesAnterior = historialRes.data
      .filter((h) => esDelMes(h.fecha_pago, -1))
      .reduce((s, h) => s + Number(h.monto), 0)
    const variacion =
      cobradoMesAnterior > 0
        ? Math.round(((cobradoMes - cobradoMesAnterior) / cobradoMesAnterior) * 100)
        : null

    const totalPendiente = pagosRes.data.reduce((s, p) => s + Number(p.monto_pendiente), 0)
    const totalCobrado = pagosRes.data.reduce((s, p) => s + Number(p.monto_cobrado), 0)

    const gastosMes = gastosRes.data
      .filter((g) => esDelMes(g.fecha, 0))
      .reduce((s, g) => s + Number(g.monto), 0)

    // Pagos urgentes: no pagados con fecha, ordenados por proximidad
    const pagosUrgentes = pagosRes.data
      .filter((p) => p.estado !== 'pagado' && p.proxima_fecha_cobro)
      .map((p) => ({
        ...p,
        proyecto: p.proyectos,
        cliente: p.proyectos?.clientes,
        dias: daysUntil(p.proxima_fecha_cobro),
      }))
      .sort((a, b) => a.dias - b.dias)
      .slice(0, 8)

    setStats({
      proyectos: { total: enProgreso + pendientes, enProgreso, pendientes, porEstado },
      cobradoMes,
      cobradoMesAnterior,
      variacion,
      totalPendiente,
      totalCobrado,
      gastosMes,
      gananciaNeta: cobradoMes - gastosMes,
      pagosUrgentes,
      ultimasTareas: tareasRes.data.map((t) => ({ ...t, proyecto: t.proyectos })),
      ultimosPagos: cobrosRes.data.map((h) => ({
        ...h,
        proyecto: h.proyectos,
        cliente: h.proyectos?.clientes,
      })),
    })
    if (!silencioso) setLoading(false)
  }, [])

  useEffect(() => {
    refetch()
  }, [refetch])

  return { stats, loading, error, refetch }
}
