import { useEffect, useState } from 'react'

// Debounce de 300ms para inputs de búsqueda (estándar del proyecto)
export function useDebounce(value, delay = 300) {
  const [debounced, setDebounced] = useState(value)

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])

  return debounced
}
