import { lazy, Suspense, useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import ProtectedRoute from '@/components/layout/ProtectedRoute'
import AppLayout from '@/components/layout/AppLayout'
import { useAuthStore } from '@/store/authStore'

// Lazy loading de rutas para reducir el bundle inicial
const Login = lazy(() => import('@/pages/Login'))
const Dashboard = lazy(() => import('@/pages/Dashboard'))
const Clientes = lazy(() => import('@/pages/Clientes'))
const ClienteDetalle = lazy(() => import('@/pages/ClienteDetalle'))
const Proyectos = lazy(() => import('@/pages/Proyectos'))
const ProyectoDetalle = lazy(() => import('@/pages/ProyectoDetalle'))
const Tareas = lazy(() => import('@/pages/Tareas'))
const Pagos = lazy(() => import('@/pages/Pagos'))
const Gastos = lazy(() => import('@/pages/Gastos'))
const Reportes = lazy(() => import('@/pages/Reportes'))
const NotFound = lazy(() => import('@/pages/NotFound'))

function RouteFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-800 border-t-transparent" />
    </div>
  )
}

export default function App() {
  const initialize = useAuthStore((s) => s.initialize)

  useEffect(() => initialize(), [initialize])

  return (
    <BrowserRouter>
      <Toaster position="top-right" />
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          {/* Ruta pública (sistema de un solo usuario: sin registro) */}
          <Route path="/login" element={<Login />} />

          {/* Rutas protegidas */}
          <Route
            element={
              <ProtectedRoute>
                <AppLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/clientes" element={<Clientes />} />
            <Route path="/clientes/:id" element={<ClienteDetalle />} />
            <Route path="/proyectos" element={<Proyectos />} />
            <Route path="/proyectos/:id" element={<ProyectoDetalle />} />
            <Route path="/tareas" element={<Tareas />} />
            <Route path="/pagos" element={<Pagos />} />
            <Route path="/gastos" element={<Gastos />} />
            <Route path="/reportes" element={<Reportes />} />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}
