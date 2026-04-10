// React hook for loading fonts on-demand
import { useState, useEffect, useCallback } from 'react'
import { loadFont, loadFonts, isFontLoaded, isFontLoading } from './fontManager'

interface UseFontLoaderResult {
  isLoaded: boolean
  isLoading: boolean
  error: Error | null
  loadFont: (family: string) => Promise<void>
}

// Hook to load a single font
export function useFontLoader(fontFamily: string): UseFontLoaderResult {
  const [isLoaded, setIsLoaded] = useState(() => isFontLoaded(fontFamily))
  const [isLoading, setIsLoading] = useState(() => isFontLoading(fontFamily))
  const [error, setError] = useState<Error | null>(null)

  useEffect(() => {
    if (isFontLoaded(fontFamily)) {
      setIsLoaded(true)
      setIsLoading(false)
      return
    }

    setIsLoading(true)
    setError(null)

    loadFont(fontFamily)
      .then(() => {
        setIsLoaded(true)
        setIsLoading(false)
      })
      .catch((err) => {
        setError(err)
        setIsLoading(false)
      })
  }, [fontFamily])

  const manualLoadFont = useCallback(async (family: string) => {
    if (isFontLoaded(family)) return

    setIsLoading(true)
    setError(null)

    try {
      await loadFont(family)
      setIsLoaded(true)
    } catch (err) {
      setError(err as Error)
    } finally {
      setIsLoading(false)
    }
  }, [])

  return { isLoaded, isLoading, error, loadFont: manualLoadFont }
}

interface UseMultipleFontsResult {
  loadedFonts: Set<string>
  loadingFonts: Set<string>
  errors: Map<string, Error>
  loadFont: (family: string) => Promise<void>
}

// Hook to load multiple fonts
export function useMultipleFonts(fontFamilies: string[]): UseMultipleFontsResult {
  const [loadedFonts, setLoadedFonts] = useState<Set<string>>(() => {
    const loaded = new Set<string>()
    fontFamilies.forEach(f => {
      if (isFontLoaded(f)) loaded.add(f)
    })
    return loaded
  })
  const [loadingFonts, setLoadingFonts] = useState<Set<string>>(new Set())
  const [errors, setErrors] = useState<Map<string, Error>>(new Map())

  useEffect(() => {
    const fontsToLoad = fontFamilies.filter(f => !isFontLoaded(f))
    if (fontsToLoad.length === 0) return

    setLoadingFonts(new Set(fontsToLoad))

    loadFonts(fontsToLoad)
      .then(() => {
        setLoadedFonts(prev => {
          const next = new Set(prev)
          fontsToLoad.forEach(f => next.add(f))
          return next
        })
        setLoadingFonts(new Set())
      })
      .catch((err) => {
        // Mark fonts as errored
        setErrors(prev => {
          const next = new Map(prev)
          fontsToLoad.forEach(f => next.set(f, err))
          return next
        })
        setLoadingFonts(new Set())
      })
  }, [fontFamilies.join(',')])

  const manualLoadFont = useCallback(async (family: string) => {
    if (isFontLoaded(family)) {
      setLoadedFonts(prev => new Set(prev).add(family))
      return
    }

    setLoadingFonts(prev => new Set(prev).add(family))

    try {
      await loadFont(family)
      setLoadedFonts(prev => new Set(prev).add(family))
      setLoadingFonts(prev => {
        const next = new Set(prev)
        next.delete(family)
        return next
      })
    } catch (err) {
      setErrors(prev => new Map(prev).set(family, err as Error))
      setLoadingFonts(prev => {
        const next = new Set(prev)
        next.delete(family)
        return next
      })
    }
  }, [])

  return { loadedFonts, loadingFonts, errors, loadFont: manualLoadFont }
}

// Hook to get recently used fonts (persisted in localStorage)
const RECENT_FONTS_KEY = 'figmaide-recent-fonts'
const MAX_RECENT_FONTS = 10

export function useRecentFonts() {
  const [recentFonts, setRecentFonts] = useState<string[]>(() => {
    try {
      const stored = localStorage.getItem(RECENT_FONTS_KEY)
      return stored ? JSON.parse(stored) : []
    } catch {
      return []
    }
  })

  const addRecentFont = useCallback((family: string) => {
    setRecentFonts(prev => {
      // Remove if exists, add to front
      const filtered = prev.filter(f => f !== family)
      const next = [family, ...filtered].slice(0, MAX_RECENT_FONTS)

      // Persist to localStorage
      try {
        localStorage.setItem(RECENT_FONTS_KEY, JSON.stringify(next))
      } catch {
        // Ignore localStorage errors
      }

      return next
    })
  }, [])

  return { recentFonts, addRecentFont }
}

export default useFontLoader
