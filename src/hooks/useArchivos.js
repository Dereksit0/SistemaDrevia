import { useCallback, useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/authStore'

const BUCKET = 'proyecto-archivos'

// Archivos de un proyecto: metadata en tabla `archivos`, binario en Storage.
// Ruta: <user_id>/<proyecto_id>/<timestamp>-<nombre> (las políticas de Storage
// solo permiten acceder a la carpeta del propio usuario).
export function useArchivos(proyectoId) {
  const user = useAuthStore((s) => s.user)
  const [archivos, setArchivos] = useState([])
  const [loading, setLoading] = useState(true)
  const [subiendo, setSubiendo] = useState(false)
  const [error, setError] = useState(null)

  const refetch = useCallback(
    async ({ silencioso = false } = {}) => {
      if (!silencioso) setLoading(true)
      setError(null)
      const { data, error: err } = await supabase
        .from('archivos')
        .select('id, nombre, storage_path, tamano, tipo_mime, created_at')
        .eq('proyecto_id', proyectoId)
        .order('created_at', { ascending: false })
      if (err) setError(err.message)
      else setArchivos(data)
      if (!silencioso) setLoading(false)
    },
    [proyectoId]
  )

  useEffect(() => {
    refetch()
  }, [refetch])

  const subir = useCallback(
    async (files) => {
      if (!user) return
      setSubiendo(true)
      for (const file of files) {
        const nombreLimpio = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
        const path = `${user.id}/${proyectoId}/${Date.now()}-${nombreLimpio}`
        const { error: upErr } = await supabase.storage.from(BUCKET).upload(path, file)
        if (upErr) {
          toast.error(`No se pudo subir ${file.name}`)
          continue
        }
        const { error: insErr } = await supabase.from('archivos').insert({
          proyecto_id: proyectoId,
          nombre: file.name,
          storage_path: path,
          tamano: file.size,
          tipo_mime: file.type || null,
        })
        if (insErr) {
          await supabase.storage.from(BUCKET).remove([path])
          toast.error(`Error registrando ${file.name}`)
        } else {
          toast.success(`${file.name} subido`)
        }
      }
      setSubiendo(false)
      await refetch({ silencioso: true })
    },
    [user, proyectoId, refetch]
  )

  const descargar = useCallback(async (archivo) => {
    const { data, error: err } = await supabase.storage
      .from(BUCKET)
      .createSignedUrl(archivo.storage_path, 60, { download: archivo.nombre })
    if (err || !data?.signedUrl) {
      toast.error('No se pudo generar el enlace de descarga')
      return
    }
    window.open(data.signedUrl, '_blank')
  }, [])

  const eliminar = useCallback(
    async (archivo) => {
      const { error: stErr } = await supabase.storage.from(BUCKET).remove([archivo.storage_path])
      if (stErr) {
        toast.error('No se pudo eliminar el archivo del almacenamiento')
        return false
      }
      const { error: dbErr } = await supabase.from('archivos').delete().eq('id', archivo.id)
      if (dbErr) {
        toast.error('No se pudo eliminar el registro del archivo')
        return false
      }
      toast.success('Archivo eliminado')
      await refetch({ silencioso: true })
      return true
    },
    [refetch]
  )

  return { archivos, loading, subiendo, error, refetch, subir, descargar, eliminar }
}
