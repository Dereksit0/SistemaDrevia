import { useEffect, useRef } from 'react'
import { supabase } from '@/lib/supabase'

// Suscripción Realtime a cambios en tablas. El callback se agrupa con un
// pequeño debounce porque un solo pago dispara varios eventos encadenados
// (insert en historial_pagos + update de pagos por el trigger de SQL).
// `enabled` permite activarlo solo en las vistas que lo necesitan.
export function useRealtime(tables, onChange, enabled = true) {
  const cbRef = useRef(onChange)
  cbRef.current = onChange
  const key = tables.join(',')

  useEffect(() => {
    if (!enabled) return
    let timer = null
    const handler = () => {
      clearTimeout(timer)
      timer = setTimeout(() => cbRef.current(), 250)
    }
    const channel = supabase.channel(`rt-${key}-${Math.random().toString(36).slice(2)}`)
    key.split(',').forEach((table) => {
      channel.on('postgres_changes', { event: '*', schema: 'public', table }, handler)
    })
    channel.subscribe()
    return () => {
      clearTimeout(timer)
      supabase.removeChannel(channel)
    }
  }, [key, enabled])
}
