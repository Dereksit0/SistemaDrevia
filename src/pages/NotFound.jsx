import { Link } from 'react-router-dom'
import { Compass } from 'lucide-react'

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-slate-50 text-center">
      <div className="rounded-full bg-slate-100 p-4">
        <Compass className="h-8 w-8 text-slate-400" />
      </div>
      <h1 className="text-2xl font-bold text-primary-800">Página no encontrada</h1>
      <p className="max-w-sm text-sm text-slate-500">
        La ruta que buscas no existe o fue movida.
      </p>
      <Link
        to="/dashboard"
        className="mt-3 rounded-lg bg-primary-800 px-4 py-2 text-sm font-medium text-white transition-all duration-200 hover:bg-primary-700"
      >
        Volver al Dashboard
      </Link>
    </div>
  )
}
