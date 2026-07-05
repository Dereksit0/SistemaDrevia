import { RefreshCw, CircleAlert } from 'lucide-react'

export default function ErrorState({ message, onRetry }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-red-200 bg-red-50 px-6 py-12 text-center">
      <CircleAlert className="mb-3 h-8 w-8 text-danger" />
      <h3 className="text-base font-semibold text-slate-800">Algo salió mal</h3>
      <p className="mt-1 max-w-sm text-sm text-slate-600">{message || 'No se pudieron cargar los datos.'}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-5 flex items-center gap-2 rounded-lg bg-primary-800 px-4 py-2 text-sm font-medium text-white transition-all duration-200 hover:bg-primary-700"
        >
          <RefreshCw className="h-4 w-4" />
          Reintentar
        </button>
      )}
    </div>
  )
}
