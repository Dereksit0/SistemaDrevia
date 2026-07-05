import { create } from 'zustand'
import { supabase } from '@/lib/supabase'

// Sistema de un solo usuario: el login pide "usuario", pero Supabase Auth
// trabaja con email, así que se mapea internamente.
const USUARIOS = {
  derek: 'dreviasolutions@gmail.com',
}

function resolverEmail(usuario) {
  const limpio = usuario.trim().toLowerCase()
  if (limpio.includes('@')) return limpio
  return USUARIOS[limpio] ?? `${limpio}@drevia.app`
}

export const useAuthStore = create((set) => ({
  user: null,
  loading: true, // true hasta que se resuelva la sesión inicial
  error: null,

  // Llamar una sola vez al montar la app. Devuelve el unsubscribe.
  initialize: () => {
    supabase.auth.getSession().then(({ data }) => {
      set({ user: data.session?.user ?? null, loading: false })
    })
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      set({ user: session?.user ?? null, loading: false })
    })
    return () => subscription.unsubscribe()
  },

  signIn: async (usuario, password) => {
    set({ error: null })
    const { data, error } = await supabase.auth.signInWithPassword({
      email: resolverEmail(usuario),
      password,
    })
    if (error) {
      const msg =
        error.message === 'Email not confirmed'
          ? 'La cuenta aún no está confirmada. Revisa tu correo.'
          : 'Usuario o contraseña incorrectos'
      set({ error: msg })
      return false
    }
    set({ user: data.user, error: null })
    return true
  },

  signOut: async () => {
    await supabase.auth.signOut()
    set({ user: null, error: null })
  },
}))
