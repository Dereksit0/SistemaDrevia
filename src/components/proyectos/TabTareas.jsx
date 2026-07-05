import { useTareas } from '@/hooks/useTareas'
import ErrorState from '@/components/ui/ErrorState'
import { TableSkeleton } from '@/components/ui/Skeleton'
import TareasBoard from '@/components/tareas/TareasBoard'

export default function TabTareas({ proyectoId }) {
  const { tareas, loading, error, refetch, crear, actualizar, eliminar, moverEstado } =
    useTareas(proyectoId)

  if (loading) return <TableSkeleton rows={4} cols={4} />
  if (error) return <ErrorState message={error} onRetry={refetch} />

  return (
    <TareasBoard
      tareas={tareas}
      moverEstado={moverEstado}
      crear={crear}
      actualizar={actualizar}
      eliminar={eliminar}
    />
  )
}
