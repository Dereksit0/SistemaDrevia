import { useRef, useState } from 'react'
import { CloudUpload, Download, FileText, Loader2, Trash2 } from 'lucide-react'
import { useArchivos } from '@/hooks/useArchivos'
import { formatDate } from '@/utils/format'
import ErrorState from '@/components/ui/ErrorState'
import ConfirmDialog from '@/components/ui/ConfirmDialog'
import { TableSkeleton } from '@/components/ui/Skeleton'

function formatBytes(bytes) {
  const n = Number(bytes) || 0
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`
  return `${(n / (1024 * 1024)).toFixed(1)} MB`
}

export default function TabArchivos({ proyectoId }) {
  const { archivos, loading, subiendo, error, refetch, subir, descargar, eliminar } =
    useArchivos(proyectoId)
  const inputRef = useRef(null)
  const [dragOver, setDragOver] = useState(false)
  const [aEliminar, setAEliminar] = useState(null)

  const handleDrop = (e) => {
    e.preventDefault()
    setDragOver(false)
    if (e.dataTransfer.files?.length) subir([...e.dataTransfer.files])
  }

  if (loading) return <TableSkeleton rows={3} cols={4} />
  if (error) return <ErrorState message={error} onRetry={refetch} />

  return (
    <div className="space-y-6">
      {/* Zona de drag & drop */}
      <div
        onDragOver={(e) => {
          e.preventDefault()
          setDragOver(true)
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed px-6 py-10 text-center transition-all duration-200 ${
          dragOver
            ? 'border-primary-800 bg-primary-800/5'
            : 'border-slate-300 bg-white hover:border-primary-800/50'
        }`}
      >
        {subiendo ? (
          <Loader2 className="mb-3 h-8 w-8 animate-spin text-primary-800" />
        ) : (
          <CloudUpload className="mb-3 h-8 w-8 text-slate-400" />
        )}
        <p className="text-sm font-medium text-slate-700">
          {subiendo ? 'Subiendo archivos…' : 'Arrastra archivos aquí o haz click para seleccionar'}
        </p>
        <p className="mt-1 text-xs text-slate-500">Se guardan en Supabase Storage</p>
        <input
          ref={inputRef}
          type="file"
          multiple
          className="hidden"
          onChange={(e) => {
            if (e.target.files?.length) subir([...e.target.files])
            e.target.value = ''
          }}
        />
      </div>

      {/* Lista de archivos */}
      <section className="rounded-lg border border-slate-200 bg-white shadow-sm">
        <h3 className="border-b border-slate-200 px-6 py-4 text-sm font-semibold text-primary-800">
          Archivos ({archivos.length})
        </h3>
        {archivos.length === 0 ? (
          <p className="px-6 py-8 text-center text-sm text-slate-500">
            No hay archivos subidos para este proyecto.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {archivos.map((a) => (
              <li
                key={a.id}
                className="flex items-center gap-3 px-6 py-3 transition-all duration-200 hover:bg-slate-50"
              >
                <FileText className="h-5 w-5 shrink-0 text-slate-400" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-800">{a.nombre}</p>
                  <p className="text-xs text-slate-500">
                    {formatBytes(a.tamano)} · {formatDate(a.created_at)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => descargar(a)}
                  className="rounded-lg p-2 text-slate-400 transition-all duration-200 hover:bg-slate-100 hover:text-primary-800"
                  aria-label={`Descargar ${a.nombre}`}
                >
                  <Download className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setAEliminar(a)}
                  className="rounded-lg p-2 text-slate-400 transition-all duration-200 hover:bg-red-50 hover:text-danger"
                  aria-label={`Eliminar ${a.nombre}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <ConfirmDialog
        open={aEliminar !== null}
        onClose={() => setAEliminar(null)}
        onConfirm={async () => {
          const ok = await eliminar(aEliminar)
          if (ok) setAEliminar(null)
        }}
        title="Eliminar archivo"
        message={`¿Eliminar "${aEliminar?.nombre}"? Se borrará permanentemente del almacenamiento.`}
      />
    </div>
  )
}
