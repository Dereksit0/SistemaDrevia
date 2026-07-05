import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import {
  ArrowLeft,
  Banknote,
  Building2,
  CalendarClock,
  FileDown,
  Mail,
  MapPin,
  Pencil,
  Phone,
  StickyNote,
  Wallet,
} from 'lucide-react'
import { useCliente } from '@/hooks/useClientes'
import { formatCurrency, formatDate } from '@/utils/format'
import { ESTADO_PAGO, ESTADO_PROYECTO, TIPO_PAGO, TIPO_PROYECTO } from '@/utils/labels'
import Badge from '@/components/ui/Badge'
import ErrorState from '@/components/ui/ErrorState'
import { CardSkeleton, Skeleton } from '@/components/ui/Skeleton'
import ClienteFormModal from '@/components/clientes/ClienteFormModal'

function StatCard({ icon: Icon, label, value, accent = 'text-primary-800' }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm transition-all duration-200 hover:shadow-md">
      <div className="flex items-center gap-2 text-sm text-slate-500">
        <Icon className="h-4 w-4" />
        {label}
      </div>
      <p className={`mt-2 text-2xl font-bold ${accent}`}>{value}</p>
    </div>
  )
}

function ContactItem({ icon: Icon, children }) {
  if (!children) return null
  return (
    <div className="flex items-center gap-2 text-sm text-slate-600">
      <Icon className="h-4 w-4 shrink-0 text-slate-400" />
      {children}
    </div>
  )
}

export default function ClienteDetalle() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { cliente, proyectos, historial, loading, error, refetch, actualizar } = useCliente(id)
  const [editando, setEditando] = useState(false)

  // Agregaciones del resumen financiero del cliente
  const resumen = useMemo(() => {
    let cobrado = 0
    let pendiente = 0
    let proximo = null
    for (const p of proyectos) {
      if (!p.pago) continue
      cobrado += Number(p.pago.monto_cobrado) || 0
      pendiente += Number(p.pago.monto_pendiente) || 0
      if (p.pago.estado !== 'pagado' && p.pago.proxima_fecha_cobro) {
        if (!proximo || p.pago.proxima_fecha_cobro < proximo) {
          proximo = p.pago.proxima_fecha_cobro
        }
      }
    }
    return { cobrado, pendiente, proximo }
  }, [proyectos])

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-6 w-40" />
        <CardSkeleton />
        <div className="grid gap-4 sm:grid-cols-3">
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>
        <CardSkeleton className="h-48" />
      </div>
    )
  }

  if (error) return <ErrorState message={error} onRetry={refetch} />

  if (!cliente) {
    return (
      <ErrorState message="Cliente no encontrado." onRetry={() => navigate('/clientes')} />
    )
  }

  return (
    <div className="space-y-6">
      <Link
        to="/clientes"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition-all duration-200 hover:text-primary-800"
      >
        <ArrowLeft className="h-4 w-4" />
        Volver a clientes
      </Link>

      {/* Info de contacto */}
      <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-primary-800">{cliente.nombre}</h1>
              <Badge variant={cliente.estado === 'activo' ? 'green' : 'slate'}>
                {cliente.estado}
              </Badge>
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <ContactItem icon={Building2}>{cliente.empresa}</ContactItem>
              <ContactItem icon={Mail}>{cliente.email}</ContactItem>
              <ContactItem icon={Phone}>{cliente.telefono}</ContactItem>
              <ContactItem icon={MapPin}>{cliente.direccion}</ContactItem>
            </div>
            {cliente.notas && (
              <div className="mt-3 flex items-start gap-2 rounded-lg bg-slate-50 p-3 text-sm text-slate-600">
                <StickyNote className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                {cliente.notas}
              </div>
            )}
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setEditando(true)}
              className="flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 transition-all duration-200 hover:bg-slate-50"
            >
              <Pencil className="h-4 w-4" />
              Editar
            </button>
            <button
              type="button"
              onClick={async () => {
                try {
                  // Carga diferida: jsPDF solo se descarga al exportar
                  const { exportarReporteClientePDF } = await import('@/utils/exports')
                  exportarReporteClientePDF({ cliente, proyectos, resumen })
                  toast.success('Reporte PDF generado')
                } catch {
                  toast.error('No se pudo generar el PDF')
                }
              }}
              className="flex items-center gap-2 rounded-lg bg-primary-800 px-3 py-2 text-sm font-medium text-white transition-all duration-200 hover:bg-primary-700"
            >
              <FileDown className="h-4 w-4" />
              Exportar reporte PDF
            </button>
          </div>
        </div>
      </div>

      {/* Resumen financiero */}
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          icon={Banknote}
          label="Total cobrado histórico"
          value={formatCurrency(resumen.cobrado)}
          accent="text-success"
        />
        <StatCard
          icon={Wallet}
          label="Total pendiente"
          value={formatCurrency(resumen.pendiente)}
          accent={resumen.pendiente > 0 ? 'text-warning' : 'text-primary-800'}
        />
        <StatCard
          icon={CalendarClock}
          label="Próximo pago"
          value={resumen.proximo ? formatDate(resumen.proximo) : 'Sin fecha'}
        />
      </div>

      {/* Proyectos del cliente */}
      <section className="rounded-lg border border-slate-200 bg-white shadow-sm">
        <h2 className="border-b border-slate-200 px-6 py-4 text-base font-semibold text-primary-800">
          Proyectos ({proyectos.length})
        </h2>
        {proyectos.length === 0 ? (
          <p className="px-6 py-8 text-center text-sm text-slate-500">
            Este cliente aún no tiene proyectos.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <th className="px-4 py-3">Proyecto</th>
                  <th className="hidden px-4 py-3 sm:table-cell">Tipo</th>
                  <th className="px-4 py-3">Estado</th>
                  <th className="hidden px-4 py-3 md:table-cell">Avance</th>
                  <th className="hidden px-4 py-3 sm:table-cell">Presupuesto</th>
                  <th className="px-4 py-3">Pago</th>
                </tr>
              </thead>
              <tbody>
                {proyectos.map((p) => {
                  const estado = ESTADO_PROYECTO[p.estado] ?? ESTADO_PROYECTO.pendiente
                  const pago = p.pago ? ESTADO_PAGO[p.pago.estado] : null
                  return (
                    <tr
                      key={p.id}
                      onClick={() => navigate(`/proyectos/${p.id}`)}
                      className="cursor-pointer border-b border-slate-100 transition-all duration-200 last:border-0 hover:bg-slate-50"
                    >
                      <td className="px-4 py-3 text-sm font-medium text-slate-800">{p.nombre}</td>
                      <td className="hidden px-4 py-3 text-sm text-slate-600 sm:table-cell">
                        {TIPO_PROYECTO[p.tipo] ?? p.tipo}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={estado.variant}>{estado.label}</Badge>
                      </td>
                      <td className="hidden px-4 py-3 md:table-cell">
                        <div className="flex items-center gap-2">
                          <div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-200">
                            <div
                              className="h-full rounded-full bg-primary-800"
                              style={{ width: `${p.avance}%` }}
                            />
                          </div>
                          <span className="text-xs text-slate-500">{p.avance}%</span>
                        </div>
                      </td>
                      <td className="hidden px-4 py-3 text-sm text-slate-600 sm:table-cell">
                        {formatCurrency(p.presupuesto_total)}
                      </td>
                      <td className="px-4 py-3">
                        {pago ? <Badge variant={pago.variant}>{pago.label}</Badge> : '—'}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Historial de pagos */}
      <section className="rounded-lg border border-slate-200 bg-white shadow-sm">
        <h2 className="border-b border-slate-200 px-6 py-4 text-base font-semibold text-primary-800">
          Historial de pagos ({historial.length})
        </h2>
        {historial.length === 0 ? (
          <p className="px-6 py-8 text-center text-sm text-slate-500">
            Sin pagos registrados todavía.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <th className="px-4 py-3">Fecha</th>
                  <th className="px-4 py-3">Proyecto</th>
                  <th className="hidden px-4 py-3 sm:table-cell">Tipo</th>
                  <th className="hidden px-4 py-3 md:table-cell">Método</th>
                  <th className="px-4 py-3 text-right">Monto</th>
                </tr>
              </thead>
              <tbody>
                {historial.map((h) => (
                  <tr key={h.id} className="border-b border-slate-100 last:border-0">
                    <td className="px-4 py-3 text-sm text-slate-600">{formatDate(h.fecha_pago)}</td>
                    <td className="px-4 py-3 text-sm font-medium text-slate-800">
                      {h.proyectos?.nombre ?? '—'}
                    </td>
                    <td className="hidden px-4 py-3 text-sm text-slate-600 sm:table-cell">
                      {TIPO_PAGO[h.tipo] ?? h.tipo}
                    </td>
                    <td className="hidden px-4 py-3 text-sm text-slate-600 md:table-cell">
                      {h.metodo || '—'}
                    </td>
                    <td className="px-4 py-3 text-right text-sm font-semibold text-success">
                      {formatCurrency(h.monto)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <ClienteFormModal
        open={editando}
        onClose={() => setEditando(false)}
        onSubmit={actualizar}
        cliente={cliente}
      />
    </div>
  )
}
