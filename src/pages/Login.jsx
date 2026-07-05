import { useState } from 'react'
import { useNavigate, Navigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2, Lock, User } from 'lucide-react'
import { loginSchema } from '@/schemas/auth'
import { useAuthStore } from '@/store/authStore'

export default function Login() {
  const navigate = useNavigate()
  const { user, loading, error, signIn } = useAuthStore()
  const [submitting, setSubmitting] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(loginSchema), defaultValues: { usuario: '', password: '' } })

  if (!loading && user) return <Navigate to="/dashboard" replace />

  const onSubmit = async ({ usuario, password }) => {
    setSubmitting(true)
    const ok = await signIn(usuario, password)
    setSubmitting(false)
    if (ok) navigate('/dashboard', { replace: true })
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-primary-900 p-4">
      <div className="w-full max-w-sm">
        {/* Branding */}
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold tracking-tight text-white">DREVIA</h1>
          <p className="mt-1 text-sm text-primary-400">Sistema de gestión de proyectos</p>
        </div>

        <div className="rounded-lg bg-white p-8 shadow-md">
          <h2 className="mb-6 text-lg font-semibold text-primary-800">Iniciar sesión</h2>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <div>
              <label htmlFor="usuario" className="mb-1 block text-sm font-medium text-slate-700">
                Usuario
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="usuario"
                  type="text"
                  autoComplete="username"
                  placeholder="derek"
                  className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm outline-none transition-all duration-200 focus:border-primary-800 focus:ring-2 focus:ring-primary-800/20"
                  {...register('usuario')}
                />
              </div>
              {errors.usuario && (
                <p className="mt-1 text-xs text-danger">{errors.usuario.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="password" className="mb-1 block text-sm font-medium text-slate-700">
                Contraseña
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="••••••••"
                  className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm outline-none transition-all duration-200 focus:border-primary-800 focus:ring-2 focus:ring-primary-800/20"
                  {...register('password')}
                />
              </div>
              {errors.password && (
                <p className="mt-1 text-xs text-danger">{errors.password.message}</p>
              )}
            </div>

            {error && (
              <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-danger">{error}</div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary-800 py-2.5 text-sm font-medium text-white transition-all duration-200 hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {submitting ? 'Entrando…' : 'Entrar'}
            </button>
          </form>
        </div>

        <p className="mt-6 text-center text-xs text-primary-500">
          © {new Date().getFullYear()} DREVIA Solutions
        </p>
      </div>
    </div>
  )
}
