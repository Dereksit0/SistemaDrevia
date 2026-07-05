import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Banknote,
  FileText,
  FolderOpen,
  ListChecks,
  Pencil,
  Receipt,
  Trash2,
} from 'lucide-react'
import { useProyecto } from '@/hooks/useProyectos'
import Badge from '@/components/ui/Badge'
import ErrorState from '@/components/ui/ErrorState'
import ConfirmDialog from '@/components/ui/ConfirmDialog'
import { CardSkeleton, Skeleton } from '@/components/ui/Skeleton'
import ProyectoFormModal from '@/components/proyectos/ProyectoFormModal'
import TabDetalles from '@/components/proyectos/TabDetalles'
import TabTareas from '@/components/proyectos/TabTareas'
import TabPagos from '@/components/proyectos/TabPagos'
import TabGastos from '@/components/proyectos/TabGastos'
import TabArchivos from '@/components/proyectos/TabArchivos'
import { ESTADO_PROYECTO, ESTADO_PAGO, TIPO_PROYECTO } from '@/utils/labels'

const TABS = [
  { id: 'detalles', label: 'Detalles', icon: FolderOpen },
  { id: 'tareas', label: 'Tareas', icon: ListChecks },
  { id: 'pagos', label: 'Pagos', icon: Banknote },
  { id: 'gastos', label: 'Gastos', icon: Receipt },
  { id: 'archivos', label: 'Archivos', icon: FileText },
]

export default function ProyectoDetalle() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { proyecto, loading, error, refetch, actualizar, eliminar } = useProyecto(id)
  const [tab, setTab] = useState('detalles')
  const [editando, setEditando] = useState(false)
  const [confirmandoEliminar, setConfirmandoEliminar] = useState(false)

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-6 w-40" />
        <CardSkeleton />
        <CardSkeleton className="h-64" />
      </div>
    )
  }

  if (error) return <ErrorState message={error} onRetry={refetch} />
  if (!proyecto) return <ErrorState message="Proyecto no encontrado." onRetry={() => navigate('/proyectos')} />

  const estado = ESTADO_PROYECTO[proyecto.estado] ?? ESTADO_PROYECTO.pendiente
  const pagoEstado = proyecto.pago ? ESTADO_PAGO[proyecto.pago.estado] : null

  return (
    <div className="space-y-6">
      <Link
        to="/proyectos"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition-all duration-200 hover:text-primary-800"
      >
        <ArrowLeft className="h-4 w-4" />
        Volver a proyectos
      </Link>

      {/* Header */}
      <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-bold text-primary-800">{proyecto.nombre}</h1>
              <Badge variant={estado.variant}>{estado.label}</Badge>
              {pagoEstado && <Badge variant={pagoEstado.variant}>Pago: {pagoEstado.label}</Badge>}
            </div>
            <p className="mt-1 text-sm text-slate-500">
              {TIPO_PROYECTO[proyecto.tipo] ?? proyecto.tipo}
              {proyecto.cliente && (
                <>
                  {' · '}
                  <Link
                    to={`/clientes/${proyecto.cliente.id}`}
                    className="font-medium text-primary-800 transition-all duration-200 hover:underline"
                  >
                    {proyecto.cliente.nombre}
                  </Link>
                </>
              )}
            </p>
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
              onClick={() => setConfirmandoEliminar(true)}
              className="flex items-center gap-2 rounded-lg border border-red-200 px-3 py-2 text-sm font-medium text-danger transition-all duration-200 hover:bg-red-50"
            >
              <Trash2 className="h-4 w-4" />
              Eliminar
            </button>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 overflow-x-auto rounded-lg border border-slate-200 bg-white p-1 shadow-sm">
        {TABS.map(({ id: tabId, label, icon: Icon }) => (
          <button
            key={tabId}
            type="button"
            onClick={() => setTab(tabId)}
            className={`flex shrink-0 items-center gap-1.5 rounded-md px-4 py-2 text-sm font-medium transition-all duration-200 ${
              tab === tabId ? 'bg-primary-800 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Icon className="h-4 w-4" />
            {label}
          </button>
        ))}
      </div>

      {tab === 'detalles' && <TabDetalles proyecto={proyecto} actualizar={actualizar} />}
      {tab === 'tareas' && <TabTareas proyectoId={id} />}
      {tab === 'pagos' && <TabPagos proyectoId={id} />}
      {tab === 'gastos' && <TabGastos proyectoId={id} presupuesto={proyecto.presupuesto_total} />}
      {tab === 'archivos' && <TabArchivos proyectoId={id} />}

      <ProyectoFormModal
        open={editando}
        onClose={() => setEditando(false)}
        onSubmit={async (values) => actualizar(values)}
        proyecto={proyecto}
      />

      <ConfirmDialog
        open={confirmandoEliminar}
        onClose={() => setConfirmandoEliminar(false)}
        onConfirm={async () => {
          const ok = await eliminar()
          if (ok) navigate('/proyectos')
        }}
        title="Eliminar proyecto"
        message={`¿Eliminar "${proyecto.nombre}"? Se eliminarán también sus tareas, pagos, gastos y archivos. Esta acción no se puede deshacer.`}
      />
    </div>
  )
}
