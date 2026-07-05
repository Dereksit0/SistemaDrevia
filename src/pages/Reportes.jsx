import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { CalendarRange, FileDown, FileSpreadsheet, FileText, Loader2, TrendingUp } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { daysUntil } from '@/utils/format'

// Carga diferida: jsPDF/xlsx (bundle pesado) solo se descargan al exportar
const cargarExports = () => import('@/utils/exports')

const SELECT =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none transition-all duration-200 focus:border-primary-800 focus:ring-2 focus:ring-primary-800/20'

function ReporteCard({ icon: Icon, titulo, descripcion, formato, children, onExport, busy }) {
  return (
    <div className="flex flex-col rounded-lg border border-slate-200 bg-white p-6 shadow-sm transition-all duration-200 hover:shadow-md">
      <div className="flex items-start gap-3">
        <div className="rounded-lg bg-primary-800/5 p-2.5">
          <Icon className="h-5 w-5 text-primary-800" />
        </div>
        <div className="flex-1">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-primary-800">{titulo}</h2>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-500">
              {formato}
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-500">{descripcion}</p>
        </div>
      </div>
      {children && <div className="mt-4">{children}</div>}
      <button
        type="button"
        onClick={onExport}
        disabled={busy}
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-primary-800 px-4 py-2 text-sm font-medium text-white transition-all duration-200 hover:bg-primary-700 disabled:opacity-60"
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />}
        {busy ? 'Generando…' : 'Exportar'}
      </button>
    </div>
  )
}

function mesActualLabel() {
  return new Date().toLocaleDateString('es-MX', { month: 'long', year: 'numeric' })
}

function esDelMesActual(fecha) {
  if (!fecha) return false
  const hoy = new Date()
  const [y, m] = fecha.slice(0, 10).split('-').map(Number)
  return y === hoy.getFullYear() && m === hoy.getMonth() + 1
}

export default function Reportes() {
  const [clientes, setClientes] = useState([])
  const [clienteSel, setClienteSel] = useState('')
  const [busy, setBusy] = useState(null) // 'cliente' | 'pagos' | 'rentabilidad' | 'mensual'

  useEffect(() => {
    supabase
      .from('clientes')
      .select('id, nombre, empresa')
      .order('nombre')
      .then(({ data }) => setClientes(data ?? []))
  }, [])

  const run = async (id, fn) => {
    setBusy(id)
    try {
      await fn()
      toast.success('Reporte generado')
    } catch (e) {
      toast.error(e.message || 'No se pudo generar el reporte')
    } finally {
      setBusy(null)
    }
  }

  // A) Reporte por cliente (PDF)
  const reporteCliente = () =>
    run('cliente', async () => {
      if (!clienteSel) throw new Error('Selecciona un cliente primero')
      const [cliRes, proysRes] = await Promise.all([
        supabase.from('clientes').select('*').eq('id', clienteSel).single(),
        supabase
          .from('proyectos')
          .select('nombre, tipo, estado, presupuesto_total, pagos(monto_cobrado, monto_pendiente, estado)')
          .eq('cliente_id', clienteSel),
      ])
      if (cliRes.error || proysRes.error) throw new Error('Error consultando datos')
      const proyectos = proysRes.data.map((p) => ({
        ...p,
        pago: Array.isArray(p.pagos) ? p.pagos[0] : p.pagos,
      }))
      const resumen = proyectos.reduce(
        (acc, p) => ({
          cobrado: acc.cobrado + Number(p.pago?.monto_cobrado ?? 0),
          pendiente: acc.pendiente + Number(p.pago?.monto_pendiente ?? 0),
        }),
        { cobrado: 0, pendiente: 0 }
      )
      const { exportarReporteClientePDF } = await cargarExports()
      exportarReporteClientePDF({ cliente: cliRes.data, proyectos, resumen })
    })

  // B) Estado de pagos (Excel)
  const reportePagos = () =>
    run('pagos', async () => {
      const { data, error } = await supabase
        .from('pagos')
        .select(
          'monto_total, monto_cobrado, monto_pendiente, proxima_fecha_cobro, estado, proyectos(nombre, clientes(nombre))'
        )
      if (error) throw new Error(error.message)
      const pagos = data
        .map((p) => ({
          ...p,
          proyecto: p.proyectos,
          cliente: p.proyectos?.clientes,
          dias: p.proxima_fecha_cobro ? daysUntil(p.proxima_fecha_cobro) : null,
        }))
        .sort((a, b) => {
          const pa = a.estado === 'pagado' ? 1 : 0
          const pb = b.estado === 'pagado' ? 1 : 0
          if (pa !== pb) return pa - pb
          if (a.dias === null) return 1
          if (b.dias === null) return -1
          return a.dias - b.dias
        })
      const { exportarEstadoPagosExcel } = await cargarExports()
      exportarEstadoPagosExcel(pagos)
    })

  // C) Rentabilidad (Excel)
  const reporteRentabilidad = () =>
    run('rentabilidad', async () => {
      const [proysRes, gastosRes] = await Promise.all([
        supabase
          .from('proyectos')
          .select('id, nombre, clientes(nombre), pagos(monto_cobrado)'),
        supabase.from('gastos').select('proyecto_id, monto'),
      ])
      if (proysRes.error || gastosRes.error) throw new Error('Error consultando datos')
      const gastosPorProyecto = {}
      for (const g of gastosRes.data) {
        gastosPorProyecto[g.proyecto_id] = (gastosPorProyecto[g.proyecto_id] ?? 0) + Number(g.monto)
      }
      const filas = proysRes.data
        .map((p) => {
          const pago = Array.isArray(p.pagos) ? p.pagos[0] : p.pagos
          const ingresos = Number(pago?.monto_cobrado ?? 0)
          const gastos = gastosPorProyecto[p.id] ?? 0
          const ganancia = ingresos - gastos
          return {
            nombre: p.nombre,
            cliente: p.clientes?.nombre,
            ingresos,
            gastos,
            ganancia,
            margen: ingresos > 0 ? (ganancia / ingresos) * 100 : null,
          }
        })
        .sort((a, b) => b.ganancia - a.ganancia)
      const { exportarRentabilidadExcel } = await cargarExports()
      exportarRentabilidadExcel(filas)
    })

  // D) Reporte mensual (PDF)
  const reporteMensual = () =>
    run('mensual', async () => {
      const inicioMes = new Date()
      inicioMes.setDate(1)
      const desde = inicioMes.toISOString().slice(0, 10)
      const [histRes, gastosRes, proysRes] = await Promise.all([
        supabase.from('historial_pagos').select('monto, fecha_pago').gte('fecha_pago', desde),
        supabase.from('gastos').select('monto, fecha').gte('fecha', desde),
        supabase.from('proyectos').select('estado'),
      ])
      if (histRes.error || gastosRes.error || proysRes.error) throw new Error('Error consultando datos')
      const { exportarReporteMensualPDF } = await cargarExports()
      exportarReporteMensualPDF({
        mes: mesActualLabel(),
        cobrado: histRes.data
          .filter((h) => esDelMesActual(h.fecha_pago))
          .reduce((s, h) => s + Number(h.monto), 0),
        gastos: gastosRes.data
          .filter((g) => esDelMesActual(g.fecha))
          .reduce((s, g) => s + Number(g.monto), 0),
        completados: proysRes.data.filter((p) => p.estado === 'completado').length,
        enProgreso: proysRes.data.filter((p) => p.estado === 'en_progreso').length,
      })
    })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-primary-800">Reportes</h1>
        <p className="text-sm text-slate-500">Exporta la información de tu negocio a PDF o Excel</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <ReporteCard
          icon={FileText}
          titulo="Reporte por cliente"
          descripcion="Proyectos del cliente con su estado de pago, total cobrado histórico y pendiente."
          formato="PDF"
          onExport={reporteCliente}
          busy={busy === 'cliente'}
        >
          <select
            value={clienteSel}
            onChange={(e) => setClienteSel(e.target.value)}
            className={SELECT}
            aria-label="Cliente del reporte"
          >
            <option value="">Selecciona un cliente…</option>
            {clientes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nombre}
                {c.empresa ? ` — ${c.empresa}` : ''}
              </option>
            ))}
          </select>
        </ReporteCard>

        <ReporteCard
          icon={FileSpreadsheet}
          titulo="Estado de pagos"
          descripcion="Todos los proyectos con total, cobrado, pendiente, % pagado y estado. Ordenado por urgencia."
          formato="Excel"
          onExport={reportePagos}
          busy={busy === 'pagos'}
        />

        <ReporteCard
          icon={TrendingUp}
          titulo="Rentabilidad"
          descripcion="Ingresos, gastos, ganancia neta y % de margen por proyecto, de mayor a menor. Marca los de margen negativo."
          formato="Excel"
          onExport={reporteRentabilidad}
          busy={busy === 'rentabilidad'}
        />

        <ReporteCard
          icon={CalendarRange}
          titulo={`Reporte mensual (${mesActualLabel()})`}
          descripcion="Resumen ejecutivo: cobrado, gastos, ganancia neta, proyectos completados vs en progreso, con gráfico."
          formato="PDF"
          onExport={reporteMensual}
          busy={busy === 'mensual'}
        />
      </div>
    </div>
  )
}
